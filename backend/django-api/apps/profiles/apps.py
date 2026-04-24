from django.apps import AppConfig


class ProfilesConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.profiles'

    def ready(self):
        from django.db.models.signals import pre_save
        from .models import SkillOnProfile

        def set_skill_priority(sender, instance, **kwargs):
            priority_map = {
                'ai_verified': 1,
                'digilocker_backed': 2,
                'course_backed': 3,
                'endorsed': 4,
                'claimed': 5,
            }
            instance.priority = priority_map.get(instance.verification_status, 5)

        pre_save.connect(set_skill_priority, sender=SkillOnProfile)
