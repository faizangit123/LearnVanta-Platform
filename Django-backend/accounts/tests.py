from secrets import token_urlsafe
from django.core import mail
from django.test import override_settings
from rest_framework.test import APITestCase
from .models import EmailVerificationToken, PasswordResetToken


@override_settings(DEBUG=False, EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class AccountTests(APITestCase):
    def test_verification_login_profile_and_reset(self):
        base = "/api/v1/auth/"
        credentials = {"email": "student@example.com", "password": token_urlsafe(20)}
        response = self.client.post(base + "register/", {**credentials, "name": "Example"})
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(self.client.post(base + "login/", credentials).status_code, 401)
        verification = EmailVerificationToken.objects.get().token
        self.assertIn(verification, mail.outbox[0].body)
        self.assertEqual(self.client.post(base + "verify-email/", {"token": verification}).status_code, 200)
        token = self.client.post(base + "login/", credentials).data["token"]
        self.client.credentials(HTTP_AUTHORIZATION="Token " + token)
        self.assertEqual(self.client.patch(base + "profile/", {"name": "Student"}).data["name"], "Student")
        self.client.post(base + "password-reset/", {"email": credentials["email"]})
        data = {"token": PasswordResetToken.objects.get().token, "password": token_urlsafe(20)}
        self.assertEqual(self.client.post(base + "password-reset/confirm/", data).status_code, 200)
        self.assertEqual(self.client.get(base + "profile/").status_code, 401)
        self.client.credentials()
        self.assertEqual(self.client.post(base + "password-reset/confirm/", data).status_code, 400)

    def test_logout_revokes_token_and_login_preserves_spaces(self):
        base = "/api/v1/auth/"
        credentials = {"email": "case@example.com", "password": " " + token_urlsafe(20) + " "}
        self.client.post(base + "register/", {**credentials, "name": "Test learner"})
        self.client.post(base + "verify-email/", {"token": EmailVerificationToken.objects.get().token})
        response = self.client.post(base + "login/", {**credentials, "email": "CASE@example.com"})
        self.client.credentials(HTTP_AUTHORIZATION="Token " + response.data["token"])
        self.assertEqual(self.client.post(base + "logout/").status_code, 200)
        self.assertEqual(self.client.get(base + "profile/").status_code, 401)
        self.client.credentials()
        credentials["password"] = credentials["password"].strip()
        self.assertEqual(self.client.post(base + "login/", credentials).status_code, 401)

    def test_mail_failure_allows_retry(self):
        from unittest.mock import patch
        data = {"email": "retry@example.com", "password": token_urlsafe(20), "name": "Test"}
        with patch("accounts.views.send_mail", return_value=0):
            response = self.client.post("/api/v1/auth/register/", data)
        self.assertEqual(response.status_code, 503)
        self.assertFalse(EmailVerificationToken.objects.exists())
        self.assertEqual(self.client.post("/api/v1/auth/register/", data).status_code, 201)
