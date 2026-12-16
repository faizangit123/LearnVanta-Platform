from django.db import transaction
from django.core.mail import send_mail
from rest_framework.exceptions import APIException
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAdminUser
from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate, get_user_model
from django.utils import timezone
from django.conf import settings
from datetime import timedelta
import secrets

from .models import UserRole, EmailVerificationToken, PasswordResetToken
from .serializers import (
    UserSerializer, RegisterSerializer, LoginSerializer,
    PasswordResetSerializer, PasswordResetConfirmSerializer, ProfileUpdateSerializer
)
from activities.models import ActivityLog

User = get_user_model()


class MailUnavailable(APIException):
    status_code = 503
    default_detail = "We couldn't send the email. Please try again later."


def deliver(**kwargs):
    # Let the surrounding transaction roll back if the provider rejects mail.
    try:
        sent = send_mail(**kwargs)
    except Exception as exc:
        raise MailUnavailable() from exc
    if not sent:
        raise MailUnavailable()


# ============================================
# LOGIN
# ============================================

@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    email = serializer.validated_data['email']
    account = User.objects.filter(email__iexact=email).first()
    user = authenticate(
        username=account.email if account else email,
        password=serializer.validated_data['password']
    )

    if not user:
        return Response({'detail': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

    # ✅ FIX: In DEBUG mode, skip email verification check
    # This allows local dev login without needing real email sending
    if not settings.DEBUG and not user.email_verified and not user.is_staff:
        return Response(
            {'detail': 'Please verify your email before signing in.'},
            status=status.HTTP_401_UNAUTHORIZED
        )

    token, _ = Token.objects.get_or_create(user=user)

    ActivityLog.objects.create(
        type=ActivityLog.ActivityType.USER_LOGIN,
        details={'user_id': str(user.id), 'user_email': user.email}
    )

    return Response({
        "token": token.key,
        "user": UserSerializer(user, context={"request": request}).data
    })


# ============================================
# REGISTER
# ============================================

@api_view(['POST'])
@permission_classes([AllowAny])
@transaction.atomic
def register_view(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()

    # Create verification token
    token = secrets.token_urlsafe(32)
    EmailVerificationToken.objects.create(
        user=user,
        token=token,
        expires_at=timezone.now() + timedelta(hours=24)
    )

    # ✅ FIX: Only send real emails in production
    # In DEBUG mode, auto-verify the user so they can login immediately
    if settings.DEBUG:
        user.email_verified = True
        user.save()
        message = 'Account created. You can login now (dev mode — email auto-verified).'
    else:
        frontend_url = settings.FRONTEND_URL
        verification_url = f"{frontend_url}/verify-email?token={token}"
        deliver(
            subject="Verify your LearnVanta account",
            message=f"Click the link below to verify your account:\n\n{verification_url}",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False
        )
        message = 'Please check your email to verify your account.'

    ActivityLog.objects.create(
        type=ActivityLog.ActivityType.USER_REGISTERED,
        details={'user_id': str(user.id), 'user_email': user.email}
    )

    return Response({
        'user': UserSerializer(user, context={"request": request}).data,
        'message': message,
    }, status=status.HTTP_201_CREATED)


# ============================================
# EMAIL VERIFICATION
# ============================================

@api_view(['POST'])
@permission_classes([AllowAny])
@transaction.atomic
def verify_email_view(request):
    token = request.data.get('token')

    try:
        verification = EmailVerificationToken.objects.select_for_update().get(token=token, used=False)
    except EmailVerificationToken.DoesNotExist:
        return Response({'detail': 'Invalid or expired token'}, status=status.HTTP_400_BAD_REQUEST)

    if verification.expires_at < timezone.now():
        return Response({'detail': 'Token has expired'}, status=status.HTTP_400_BAD_REQUEST)

    verification.user.email_verified = True
    verification.user.save(update_fields=['email_verified'])
    verification.used = True
    verification.save()

    return Response({'success': True})


@api_view(['POST'])
@permission_classes([AllowAny])
@transaction.atomic
def resend_verification_view(request):
    email = request.data.get('email')

    try:
        user = User.objects.get(email__iexact=email)
    except User.DoesNotExist:
        return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

    if user.email_verified:
        return Response({'detail': 'Email already verified'}, status=status.HTTP_400_BAD_REQUEST)

    EmailVerificationToken.objects.filter(user=user, used=False).update(used=True)

    token = secrets.token_urlsafe(32)
    EmailVerificationToken.objects.create(
        user=user,
        token=token,
        expires_at=timezone.now() + timedelta(hours=24)
    )

    frontend_url = settings.FRONTEND_URL
    verification_url = f"{frontend_url}/verify-email?token={token}"
    deliver(
        subject="Verify your LearnVanta account",
        message=f"Click the link below to verify your account:\n\n{verification_url}",
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )

    return Response({'message': 'Verification email sent'})


# ============================================
# PASSWORD RESET
# ============================================

@api_view(['POST'])
@permission_classes([AllowAny])
@transaction.atomic
def password_reset_view(request):
    serializer = PasswordResetSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    try:
        user = User.objects.get(email__iexact=serializer.validated_data['email'])
    except User.DoesNotExist:
        return Response({'message': 'If the email exists, a reset link has been sent'})

    token = secrets.token_urlsafe(32)
    PasswordResetToken.objects.create(
        user=user,
        token=token,
        expires_at=timezone.now() + timedelta(hours=1)
    )

    frontend_url = settings.FRONTEND_URL
    reset_url = f"{frontend_url}/reset-password?token={token}"
    deliver(
        subject="Reset your LearnVanta password",
        message=f"Click the link below to reset your password:\n\n{reset_url}",
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )

    return Response({'message': 'If the email exists, a reset link has been sent'})


@api_view(['POST'])
@permission_classes([AllowAny])
@transaction.atomic
def password_reset_confirm_view(request):
    serializer = PasswordResetConfirmSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    try:
        reset_token = PasswordResetToken.objects.select_for_update().get(
            token=serializer.validated_data['token'],
            used=False
        )
    except PasswordResetToken.DoesNotExist:
        return Response({'detail': 'Invalid or expired token'}, status=status.HTTP_400_BAD_REQUEST)

    if reset_token.expires_at < timezone.now():
        return Response({'detail': 'Token has expired'}, status=status.HTTP_400_BAD_REQUEST)

    user = reset_token.user
    user.set_password(serializer.validated_data['password'])
    user.save()

    PasswordResetToken.objects.filter(user=user, used=False).update(used=True)
    Token.objects.filter(user=user).delete()

    return Response({'success': True})


# ============================================
# LOGOUT
# ============================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    Token.objects.filter(user=request.user).delete()
    return Response({'success': True})

# ============================================
# PROFILE
# ============================================

class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user

    def update(self, request, *args, **kwargs):
        serializer = ProfileUpdateSerializer(
            instance=request.user,
            data=request.data,
            partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()

        ActivityLog.objects.create(
            type=ActivityLog.ActivityType.PROFILE_UPDATED,
            details={'user_id': str(request.user.id), 'user_email': request.user.email}
        )

        return Response(UserSerializer(request.user, context={"request": request}).data)


@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_users(request):
    return Response(UserSerializer(User.objects.order_by("-created_at"), many=True).data)


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAdminUser])
@transaction.atomic
def manage_user(request, user_id):
    if not request.user.is_superuser or request.user.pk == user_id:
        return Response({"detail": "Only a superuser can manage other accounts."}, status=403)
    user = get_object_or_404(User.objects.select_for_update(), pk=user_id)
    if user.is_superuser:
        return Response({"detail": "Superuser accounts are protected."}, status=403)
    if request.method == "DELETE":
        user.delete()
        return Response(status=204)
    role = request.data.get("role")
    if role not in UserRole.RoleChoices.values:
        return Response({"detail": "Choose admin or user."}, status=400)
    user.roles.exclude(role=role).delete()
    user.roles.update_or_create(role=role, defaults={"granted_by": request.user})
    user.is_staff = role == UserRole.RoleChoices.ADMIN
    user.save(update_fields=["is_staff"])
    Token.objects.filter(user=user).delete()
    return Response(UserSerializer(user, context={"request": request}).data)
