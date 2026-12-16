import os

from django.http import JsonResponse


class DuringTransfer:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if os.environ.get("LEARNVANTA_READ_ONLY") == "1" and request.path != "/api/health/":
            return JsonResponse(
                {"detail": "Moving classroom data. Please try again in a minute."},
                status=503, headers={"Retry-After": "60"},
            )
        return self.get_response(request)
