from django.apps import AppConfig


class VerificationConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name  = "apps.verification"
    label = "verification"
    verbose_name = "Candidate Verification"

    def ready(self):
        # Register post_save signal handlers for trust score recalculation.
        import apps.verification.signals  # noqa: F401
