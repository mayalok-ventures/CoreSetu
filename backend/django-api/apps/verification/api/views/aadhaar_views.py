"""
Aadhaar OKYC API Views
========================
POST /api/verify/aadhaar/initiate/  — start OKYC session
POST /api/verify/aadhaar/confirm/   — submit OTP and complete verification

Rate limiting:
  Max 3 OKYC attempts per user per calendar day, enforced via Django cache.
  Cache key: aadhaar_attempts:<user_id>:<YYYY-MM-DD>
  TTL: 86400 seconds (24 h, rolling from first attempt of the day).

Authentication:
  IsAuthenticated (JWT via djangorestframework-simplejwt).

Input validation:
  Handled inline with DRF serializers and explicit checks before calling
  the service layer so no invalid data ever reaches the aggregator.
"""

import logging
from datetime import datetime, timezone

from django.core.cache import cache
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.verification.models import CandidateProfile
from apps.verification.services.aadhaar_service import (
    AadhaarInvalidInput,
    AadhaarService,
    AadhaarServiceUnavailable,
    AadhaarVerificationFailed,
)

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------
_DAILY_ATTEMPT_LIMIT = 3
_CACHE_TTL_SECONDS   = 86_400  # 24 hours


# ---------------------------------------------------------------------------
# Input Serializers
# ---------------------------------------------------------------------------

class InitiateOKYCSerializer(serializers.Serializer):
    aadhaar_number = serializers.CharField(
        min_length=12,
        max_length=14,         # allow "XXXX XXXX XXXX" spaced format
        help_text="12-digit Aadhaar number.",
    )

    def validate_aadhaar_number(self, value: str) -> str:
        """Strip spaces/hyphens and confirm 12 digits."""
        cleaned = value.replace(" ", "").replace("-", "")
        if not cleaned.isdigit() or len(cleaned) != 12:
            raise serializers.ValidationError(
                "Aadhaar number must be exactly 12 digits."
            )
        return cleaned


class ConfirmOKYCSerializer(serializers.Serializer):
    request_id = serializers.CharField(
        max_length=255,
        help_text="Session token returned by the initiate endpoint.",
    )
    otp = serializers.CharField(
        min_length=4,
        max_length=8,
        help_text="OTP sent to the Aadhaar-linked mobile number.",
    )

    def validate_otp(self, value: str) -> str:
        if not value.strip().isdigit():
            raise serializers.ValidationError("OTP must be numeric.")
        return value.strip()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _get_client_ip(request) -> str:
    """Extract the real client IP, honouring X-Forwarded-For if present."""
    xff = request.META.get("HTTP_X_FORWARDED_FOR")
    if xff:
        return xff.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR", "")


def _get_attempt_cache_key(user_id: int) -> str:
    today = datetime.now(tz=timezone.utc).strftime("%Y-%m-%d")
    return f"aadhaar_attempts:{user_id}:{today}"


def _check_rate_limit(user_id: int) -> tuple[bool, int]:
    """
    Returns (is_allowed, attempts_remaining).
    Increments the attempt counter atomically.
    """
    key      = _get_attempt_cache_key(user_id)
    attempts = cache.get(key, 0)

    if attempts >= _DAILY_ATTEMPT_LIMIT:
        return False, 0

    # Increment — use add() on first call to set TTL, incr() thereafter
    if attempts == 0:
        cache.set(key, 1, timeout=_CACHE_TTL_SECONDS)
    else:
        cache.incr(key)

    return True, _DAILY_ATTEMPT_LIMIT - (attempts + 1)


def _get_or_create_candidate(user) -> CandidateProfile:
    """Lazily create CandidateProfile if the user doesn't have one yet."""
    profile, _ = CandidateProfile.objects.get_or_create(user=user)
    return profile


# ---------------------------------------------------------------------------
# View 1 — Initiate OKYC
# ---------------------------------------------------------------------------

class AadhaarInitiateView(APIView):
    """
    POST /api/verify/aadhaar/initiate/

    Request body:
        { "aadhaar_number": "123456789012" }

    Response (200):
        {
            "request_id": "<session token>",
            "share_code": "<4-digit share code>",
            "message":    "OTP sent to Aadhaar-linked mobile number.",
            "attempts_remaining": 2
        }

    Response (429):
        { "detail": "Daily attempt limit reached. Try again tomorrow." }
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        # --- Rate limiting ---
        allowed, attempts_remaining = _check_rate_limit(request.user.id)
        if not allowed:
            logger.warning(
                "[AadhaarInitiate] Rate limit exceeded for user=%s", request.user.id
            )
            return Response(
                {
                    "detail": (
                        f"You have reached the daily limit of "
                        f"{_DAILY_ATTEMPT_LIMIT} Aadhaar verification attempts. "
                        "Please try again tomorrow."
                    )
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        # --- Input validation ---
        serializer = InitiateOKYCSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"detail": "Invalid input.", "errors": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        aadhaar_number = serializer.validated_data["aadhaar_number"]

        # --- Guard: already verified ---
        candidate = _get_or_create_candidate(request.user)
        if candidate.aadhaar_verified:
            return Response(
                {"detail": "Aadhaar is already verified for this account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # --- Call service ---
        service = AadhaarService()
        try:
            result = service.initiate_okyc(
                aadhaar_number=aadhaar_number,
                candidate_id=candidate.pk,
            )
        except AadhaarInvalidInput as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except AadhaarServiceUnavailable as exc:
            logger.error("[AadhaarInitiate] Service unavailable: %s", exc)
            return Response(
                {"detail": "Aadhaar verification service is temporarily unavailable. Please try again later."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except AadhaarVerificationFailed as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
        except Exception as exc:
            logger.exception("[AadhaarInitiate] Unexpected error: %s", exc)
            return Response(
                {"detail": "An unexpected error occurred. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {
                **result,
                "attempts_remaining": attempts_remaining,
            },
            status=status.HTTP_200_OK,
        )


# ---------------------------------------------------------------------------
# View 2 — Confirm OTP (Complete OKYC)
# ---------------------------------------------------------------------------

class AadhaarConfirmView(APIView):
    """
    POST /api/verify/aadhaar/confirm/

    Request body:
        { "request_id": "<token>", "otp": "123456" }

    Response (200):
        {
            "verified": true,
            "name":     "Rahul Sharma",
            "dob":      "1990-05-21",
            "gender":   "M",
            "message":  "Aadhaar verification successful."
        }

    Response (422):
        { "detail": "Invalid or expired OTP." }
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        # --- Input validation ---
        serializer = ConfirmOKYCSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"detail": "Invalid input.", "errors": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        request_id = serializer.validated_data["request_id"]
        otp        = serializer.validated_data["otp"]

        # --- Candidate must exist ---
        try:
            candidate = CandidateProfile.objects.get(user=request.user)
        except CandidateProfile.DoesNotExist:
            return Response(
                {"detail": "No verification profile found. Please initiate verification first."},
                status=status.HTTP_404_NOT_FOUND,
            )

        # --- Guard: already verified ---
        if candidate.aadhaar_verified:
            return Response(
                {"detail": "Aadhaar is already verified for this account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ip_address = _get_client_ip(request)

        # --- Call service ---
        service = AadhaarService()
        try:
            result = service.verify_otp(
                request_id=request_id,
                otp=otp,
                candidate_id=candidate.pk,
                ip_address=ip_address,
            )
        except AadhaarInvalidInput as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except AadhaarServiceUnavailable as exc:
            logger.error("[AadhaarConfirm] Service unavailable: %s", exc)
            return Response(
                {"detail": "Aadhaar verification service is temporarily unavailable. Please try again later."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except AadhaarVerificationFailed as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
        except Exception as exc:
            logger.exception("[AadhaarConfirm] Unexpected error: %s", exc)
            return Response(
                {"detail": "An unexpected error occurred. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(result, status=status.HTTP_200_OK)
