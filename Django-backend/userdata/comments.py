from hashlib import sha256
from secrets import token_urlsafe

from django.shortcuts import get_object_or_404
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView

from content.views import maths_videos
from .models import LessonComment


class CommentLimit(SimpleRateThrottle):
    scope = "comments"
    rate = "6/min"

    def get_cache_key(self, request, view):
        if request.method != "POST":
            return None
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


def digest(value):
    return sha256(value.encode()).hexdigest()


class Discussion(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [CommentLimit]

    def get(self, request, video_id):
        video = get_object_or_404(maths_videos(), pk=video_id)
        rows = LessonComment.objects.filter(video=video)
        if not request.user.is_staff:
            rows = rows.filter(approved=True)
        return Response(list(rows.values("id", "message", "created_at", "approved")[:100]))

    def post(self, request, video_id):
        video = get_object_or_404(maths_videos(), pk=video_id)
        message = request.data.get("message") if isinstance(request.data, dict) else None
        if not isinstance(message, str) or not 1 <= len(message.strip()) <= 600 or "\x00" in message:
            return Response({"detail": "Enter a comment of up to 600 characters."}, status=400)
        receipt = token_urlsafe(32)
        row = LessonComment.objects.create(video=video, message=message.strip(),
                                           approved=request.user.is_staff, receipt_hash=digest(receipt))
        return Response({"id": row.id, "message": row.message, "receipt": receipt,
                         "created_at": row.created_at, "approved": row.approved}, status=201)


class Moderate(APIView):
    def get_permissions(self):
        return [AllowAny()] if self.request.method == "DELETE" else [IsAdminUser()]

    def patch(self, request, comment_id):
        row = get_object_or_404(LessonComment, pk=comment_id)
        row.approved = True
        row.save(update_fields=["approved"])
        return Response({"approved": True})

    def delete(self, request, comment_id):
        rows = LessonComment.objects.filter(pk=comment_id)
        if not request.user.is_staff:
            receipt = request.data.get("receipt") if isinstance(request.data, dict) else None
            if not isinstance(receipt, str) or len(receipt) > 100:
                return Response(status=403)
            rows = rows.filter(receipt_hash=digest(receipt))
        if not rows.delete()[0]:
            return Response(status=404)
        return Response(status=204)
