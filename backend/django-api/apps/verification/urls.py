from django.urls import path

from apps.verification.api.views.aadhaar_views import (
    AadhaarConfirmView,
    AadhaarInitiateView,
)
from apps.verification.api.views.epfo_views import (
    EmploymentVerifyStatusView,
    EmploymentVerifyView,
)
from apps.verification.api.views.skill_views import (
    CodeResultsView,
    CodeSubmitView,
    SimulationGenerateView,
    SimulationSubmitView,
)

app_name = "verification"

urlpatterns = [
    # ── Aadhaar OKYC ─────────────────────────────────────────────────
    path("aadhaar/initiate/", AadhaarInitiateView.as_view(), name="aadhaar-initiate"),
    path("aadhaar/confirm/",  AadhaarConfirmView.as_view(),  name="aadhaar-confirm"),

    # ── EPFO Employment ───────────────────────────────────────────────
    path("employment/",        EmploymentVerifyView.as_view(),       name="employment-verify"),
    path("employment/status/", EmploymentVerifyStatusView.as_view(), name="employment-status"),

    # ── Coding Test (Judge0) ──────────────────────────────────────────
    path("skills/code/submit/",  CodeSubmitView.as_view(),  name="code-submit"),
    path("skills/code/results/", CodeResultsView.as_view(), name="code-results"),

    # ── AI Simulation ─────────────────────────────────────────────────
    path("skills/simulation/",        SimulationGenerateView.as_view(), name="simulation-generate"),
    path("skills/simulation/submit/", SimulationSubmitView.as_view(),   name="simulation-submit"),
]
