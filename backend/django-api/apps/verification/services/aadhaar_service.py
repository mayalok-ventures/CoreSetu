"""
Aadhaar OKYC Verification Service
===================================
Wraps a third-party OKYC aggregator (Setu / Zoop style).
Replace the placeholder constants below with real credentials before go-live.

Flow:
  1. Client calls initiate_okyc()  → aggregator sends OTP to resident's phone
  2. Client calls verify_otp()     → aggregator validates OTP, returns eKYC XML
  3. Service parses XML, updates CandidateProfile, writes VerificationAuditLog

References:
  - Setu OKYC v2: https://docs.setu.co/data/aadhaar-kyc/overview
  - Zoop Aadhaar OKYC: https://zoop.one/developer/
"""

import logging
import os
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from typing import Optional

import requests

from apps.verification.models import CandidateProfile, VerificationAuditLog

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# ⚙️  Configuration — loaded from environment variables
# ---------------------------------------------------------------------------
AADHAAR_API_URL = os.getenv("AADHAAR_API_URL", "https://api.placeholder-aggregator.in/v2/aadhaar/okyc")
AADHAAR_API_KEY = os.getenv("AADHAAR_API_KEY", "")

# Timeout for outbound HTTP calls (seconds)
_REQUEST_TIMEOUT = 15


# ---------------------------------------------------------------------------
# Custom Exceptions
# ---------------------------------------------------------------------------

class AadhaarServiceUnavailable(Exception):
    """Raised when the upstream OKYC aggregator cannot be reached."""


class AadhaarVerificationFailed(Exception):
    """Raised when the aggregator rejects the OTP or aadhaar number."""


class AadhaarInvalidInput(Exception):
    """Raised when the supplied input fails basic format validation."""


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------

class AadhaarService:
    """
    Stateless service class for Aadhaar OKYC operations.
    All public methods accept raw inputs and return plain dicts.
    """

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def initiate_okyc(self, aadhaar_number: str, candidate_id: int) -> dict:
        """
        Start an OKYC session for the given Aadhaar number.

        Args:
            aadhaar_number: 12-digit Aadhaar number (digits only).
            candidate_id:   PK of the CandidateProfile record.

        Returns:
            {
                "request_id": "<aggregator session id>",
                "share_code": "<4-digit share code for XML decryption>",
                "message":    "OTP sent to registered mobile."
            }

        Raises:
            AadhaarInvalidInput:      If aadhaar_number fails format check.
            AadhaarServiceUnavailable: If the aggregator is unreachable.
            AadhaarVerificationFailed: If the aggregator returns an error.
        """
        self._validate_aadhaar_number(aadhaar_number)
        candidate = self._get_candidate(candidate_id)

        payload = {
            "aadhaar_number": aadhaar_number,
            "consent":        "Y",
        }

        logger.info(
            "[AadhaarOKYC] Initiating OKYC for candidate_id=%s", candidate_id
        )

        raw_response = self._post(
            endpoint="/initiate",
            payload=payload,
            candidate=candidate,
            action="aadhaar_okyc_initiate",
        )

        # ---- Parse aggregator response --------------------------------
        # Aggregator is expected to return:
        #   { "request_id": "...", "share_code": "...", "status": "OTP_SENT" }
        request_id = raw_response.get("request_id") or raw_response.get("requestId")
        share_code = raw_response.get("share_code") or raw_response.get("shareCode")

        if not request_id:
            raise AadhaarVerificationFailed(
                "Aggregator response missing 'request_id'. "
                f"Raw response: {raw_response}"
            )

        self._write_audit_log(
            candidate=candidate,
            action="aadhaar_okyc_initiate_success",
            old_value="",
            new_value=f"request_id={request_id}",
            ip_address=None,
        )

        return {
            "request_id": request_id,
            "share_code": share_code,
            "message":    "OTP sent to Aadhaar-linked mobile number.",
        }

    # ------------------------------------------------------------------

    def verify_otp(
        self,
        request_id: str,
        otp: str,
        candidate_id: int,
        ip_address: Optional[str] = None,
    ) -> dict:
        """
        Submit OTP to complete OKYC and update the candidate's profile.

        On success:
          - Sets CandidateProfile.aadhaar_verified = True
          - Sets CandidateProfile.aadhaar_verified_at = now()
          - Persists name / dob / gender parsed from eKYC XML into the
            related User model's name field and a JSON verification blob.
          - Writes a VerificationAuditLog entry.

        Args:
            request_id:   Session token returned by initiate_okyc().
            otp:          6-digit OTP entered by the candidate.
            candidate_id: PK of the CandidateProfile record.
            ip_address:   Caller's IP for audit trail (optional).

        Returns:
            {
                "verified":   True,
                "name":       "<full name from eKYC>",
                "dob":        "<date of birth YYYY-MM-DD>",
                "gender":     "M | F | T",
                "message":    "Aadhaar verification successful."
            }

        Raises:
            AadhaarServiceUnavailable: If the aggregator is unreachable.
            AadhaarVerificationFailed: If the OTP is wrong / expired.
        """
        if not otp or not otp.strip().isdigit():
            raise AadhaarInvalidInput("OTP must be numeric.")

        candidate = self._get_candidate(candidate_id)

        payload = {
            "request_id": request_id,
            "otp":        otp.strip(),
        }

        logger.info(
            "[AadhaarOKYC] Verifying OTP for candidate_id=%s request_id=%s",
            candidate_id, request_id,
        )

        raw_response = self._post(
            endpoint="/verify-otp",
            payload=payload,
            candidate=candidate,
            action="aadhaar_otp_verify",
        )

        # ---- Parse eKYC data -----------------------------------------
        # Aggregator may return:
        #   { "status": "SUCCESS", "kyc_xml": "<KycRes ...>...</KycRes>",
        #     "name": "...", "dob": "...", "gender": "..." }
        # Some aggregators embed the XML; others return parsed fields directly.
        kyc_data = self._extract_kyc_data(raw_response)

        # ---- Persist to DB -------------------------------------------
        now = datetime.now(tz=timezone.utc)
        old_value = str(candidate.aadhaar_verified)

        candidate.aadhaar_verified    = True
        candidate.aadhaar_verified_at = now
        candidate.save(update_fields=["aadhaar_verified", "aadhaar_verified_at", "updated_at"])

        # Persist name/dob/gender on the linked User record
        user = candidate.user
        if kyc_data.get("name") and not user.name:
            user.name = kyc_data["name"]
        # Store structured eKYC verification blob
        verification_blob = user.verification or {}
        verification_blob["aadhaar"] = {
            "verified":  True,
            "name":      kyc_data.get("name"),
            "dob":       kyc_data.get("dob"),
            "gender":    kyc_data.get("gender"),
            "verified_at": now.isoformat(),
        }
        user.verification = verification_blob
        user.save(update_fields=["name", "verification"])

        self._write_audit_log(
            candidate=candidate,
            action="aadhaar_verified",
            old_value=old_value,
            new_value="True",
            ip_address=ip_address,
        )

        logger.info(
            "[AadhaarOKYC] Candidate %s successfully verified.", candidate_id
        )

        return {
            "verified": True,
            "name":     kyc_data.get("name"),
            "dob":      kyc_data.get("dob"),
            "gender":   kyc_data.get("gender"),
            "message":  "Aadhaar verification successful.",
        }

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    def _post(
        self,
        endpoint: str,
        payload: dict,
        candidate: CandidateProfile,
        action: str,
    ) -> dict:
        """
        Execute an authenticated POST to the aggregator and return the
        parsed JSON body.  Writes audit logs for both outbound call and
        the raw response.
        """
        url = AADHAAR_API_URL.rstrip("/") + endpoint
        headers = {
            "x-api-key":   AADHAAR_API_KEY,
            "Content-Type": "application/json",
            "Accept":       "application/json",
        }

        # Log the outbound call (never log the raw aadhaar number in prod)
        self._write_audit_log(
            candidate=candidate,
            action=f"{action}_request",
            old_value="",
            new_value=f"endpoint={endpoint}",
        )

        try:
            response = requests.post(
                url,
                json=payload,
                headers=headers,
                timeout=_REQUEST_TIMEOUT,
            )
        except requests.exceptions.Timeout:
            logger.error("[AadhaarOKYC] Timeout calling %s", url)
            raise AadhaarServiceUnavailable(
                "Aadhaar verification service timed out. Please try again later."
            )
        except requests.exceptions.ConnectionError as exc:
            logger.error("[AadhaarOKYC] Connection error: %s", exc)
            raise AadhaarServiceUnavailable(
                "Unable to reach Aadhaar verification service. Please try again later."
            )
        except requests.exceptions.RequestException as exc:
            logger.error("[AadhaarOKYC] Unexpected request error: %s", exc)
            raise AadhaarServiceUnavailable(str(exc))

        # Log raw response status
        self._write_audit_log(
            candidate=candidate,
            action=f"{action}_response",
            old_value="",
            new_value=f"http_status={response.status_code}",
        )

        # Surface aggregator-level errors
        if response.status_code == 503:
            raise AadhaarServiceUnavailable("Aggregator returned 503 Service Unavailable.")

        try:
            data = response.json()
        except ValueError:
            raise AadhaarServiceUnavailable(
                f"Aggregator returned non-JSON response (HTTP {response.status_code})."
            )

        if response.status_code not in (200, 201):
            error_msg = data.get("message") or data.get("error") or str(data)
            logger.warning("[AadhaarOKYC] Aggregator error %s: %s", response.status_code, error_msg)
            raise AadhaarVerificationFailed(error_msg)

        # Surface application-level failures embedded in a 200
        status_field = data.get("status", "").upper()
        if status_field in ("FAILED", "ERROR", "REJECTED"):
            raise AadhaarVerificationFailed(
                data.get("message", "Aadhaar verification failed.")
            )

        return data

    # ------------------------------------------------------------------

    @staticmethod
    def _extract_kyc_data(raw_response: dict) -> dict:
        """
        Extract name / dob / gender from the aggregator response.

        Handles two common response shapes:
        1. Flat: { "name": "...", "dob": "...", "gender": "..." }
        2. Embedded XML in "kyc_xml" key (Setu-style).
        """
        # Shape 1: parsed fields directly available
        if raw_response.get("name"):
            return {
                "name":   raw_response.get("name"),
                "dob":    raw_response.get("dob") or raw_response.get("date_of_birth"),
                "gender": raw_response.get("gender"),
            }

        # Shape 2: parse from embedded eKYC XML
        kyc_xml: str = (
            raw_response.get("kyc_xml")
            or raw_response.get("kycXml")
            or raw_response.get("xml_data")
            or ""
        )
        if kyc_xml:
            return AadhaarService._parse_ekyc_xml(kyc_xml)

        # Shape 3: nested under a "data" key
        nested = raw_response.get("data", {})
        if nested:
            return {
                "name":   nested.get("name"),
                "dob":    nested.get("dob") or nested.get("date_of_birth"),
                "gender": nested.get("gender"),
            }

        return {}

    # ------------------------------------------------------------------

    @staticmethod
    def _parse_ekyc_xml(xml_string: str) -> dict:
        """
        Parse the Aadhaar eKYC XML to extract personal details.

        Standard eKYC XML attributes (UIDAI spec):
          <KycRes ... Po="..." name="..." dob="..." gender="M|F|T" ... />
        """
        try:
            root = ET.fromstring(xml_string)
            # The <Poi> element holds personal details in UIDAI XML.
            poi = root.find(".//Poi")
            if poi is not None:
                return {
                    "name":   poi.get("name"),
                    "dob":    poi.get("dob"),
                    "gender": poi.get("gender"),
                }
            # Fallback: attributes directly on root (some aggregator wrappers)
            return {
                "name":   root.get("name"),
                "dob":    root.get("dob"),
                "gender": root.get("gender"),
            }
        except ET.ParseError as exc:
            logger.warning("[AadhaarOKYC] Could not parse eKYC XML: %s", exc)
            return {}

    # ------------------------------------------------------------------

    @staticmethod
    def _validate_aadhaar_number(aadhaar_number: str) -> None:
        """Basic format check — 12 digits only."""
        cleaned = aadhaar_number.replace(" ", "").replace("-", "")
        if not cleaned.isdigit() or len(cleaned) != 12:
            raise AadhaarInvalidInput(
                "Aadhaar number must be exactly 12 digits."
            )

    # ------------------------------------------------------------------

    @staticmethod
    def _get_candidate(candidate_id: int) -> CandidateProfile:
        try:
            return CandidateProfile.objects.select_related("user").get(pk=candidate_id)
        except CandidateProfile.DoesNotExist:
            raise AadhaarVerificationFailed(
                f"CandidateProfile {candidate_id} not found."
            )

    # ------------------------------------------------------------------

    @staticmethod
    def _write_audit_log(
        candidate: CandidateProfile,
        action: str,
        old_value: str,
        new_value: str,
        ip_address: Optional[str] = None,
    ) -> None:
        """Append an immutable row to VerificationAuditLog."""
        try:
            VerificationAuditLog.objects.create(
                candidate=candidate,
                action=action,
                old_value=old_value,
                new_value=new_value,
                ip_address=ip_address,
            )
        except Exception as exc:  # never let audit failure break the main flow
            logger.error("[AadhaarOKYC] Audit log write failed: %s", exc)
