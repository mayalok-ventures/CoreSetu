import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / '.env')

SECRET_KEY = os.getenv('SECRET_KEY', 'django-insecure-change-me-in-production')

DEBUG = os.getenv('DEBUG', 'False').lower() in ('true', '1', 'yes')

ALLOWED_HOSTS = ['*']

INSTALLED_APPS = [
    'daphne',
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'corsheaders',
    'channels',
    'django_celery_beat',
    'apps.users',
    'apps.feed',
    'apps.messaging',
    'apps.relationships',
    'apps.notifications',
    'apps.hashtags',
    'apps.jobs',
    'apps.knowledge',
    'apps.upload',
    'apps.skills',
    'apps.profiles',
    'apps.verification',
    'encrypted_model_fields',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'coresetu.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

ASGI_APPLICATION = 'coresetu.asgi.application'

if os.getenv('USE_SQLITE') == '1':
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / 'db.sqlite3',
        }
    }
else:
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.postgresql',
            'NAME': os.getenv('DB_NAME', 'coresetu'),
            'USER': os.getenv('DB_USER', 'postgres'),
            'PASSWORD': os.getenv('DB_PASSWORD', ''),
            'HOST': os.getenv('DB_HOST', 'localhost'),
            'PORT': os.getenv('DB_PORT', '5432'),
        }
    }

AUTH_USER_MODEL = 'users.User'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

APPEND_SLASH = False

# Django REST Framework
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
}

# Simple JWT
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(days=10),
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': os.getenv('JWT_SECRET', SECRET_KEY),
    'USER_ID_FIELD': 'id',
}

# CORS
CORS_ALLOW_ALL_ORIGINS = True
CORS_ALLOW_CREDENTIALS = True

# Channels / Redis
REDIS_URL = os.getenv('REDIS_URL', 'redis://localhost:6379/0')

CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels_redis.core.RedisChannelLayer',
        'CONFIG': {
            'hosts': [REDIS_URL],
        },
    },
}

# Celery
CELERY_BROKER_URL = REDIS_URL
CELERY_RESULT_BACKEND = REDIS_URL

# Celery Beat Schedule
from celery.schedules import crontab

CELERY_BEAT_SCHEDULE = {
    'update-all-college-stats': {
        'task': 'apps.profiles.tasks.update_all_college_placement_stats',
        'schedule': crontab(hour=2, minute=0),
    },
    'update-all-company-trust-scores': {
        'task': 'apps.profiles.tasks.update_all_company_trust_scores',
        'schedule': crontab(hour=3, minute=0, day_of_week=1),
    },
    'update-all-creator-stats': {
        'task': 'apps.profiles.tasks.update_all_creator_stats',
        'schedule': crontab(hour=4, minute=0),
    },
    # Trust Score — weekly score decay check (every Monday 5 AM UTC)
    'apply-trust-score-decay': {
        'task': 'apps.verification.tasks.apply_decay_all_candidates',
        'schedule': crontab(hour=5, minute=0, day_of_week=1),
    },
    # Trust Score — full weekly recalculation (every Sunday 1 AM UTC)
    'recalculate-all-trust-scores': {
        'task': 'apps.verification.tasks.recalculate_all_scores_task',
        'schedule': crontab(hour=1, minute=0, day_of_week=0),
    },
    # Skill Simulations — assign weekly scenarios (every Monday 9 AM UTC)
    'schedule-weekly-simulations': {
        'task': 'apps.verification.tasks.schedule_weekly_simulations_task',
        'schedule': crontab(hour=9, minute=0, day_of_week=1),
    },
}

# ---------------------------------------------------------------------------
# django-encrypted-model-fields
# ---------------------------------------------------------------------------
# Generate a key once and store it in .env / secrets manager:
#   from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())
# Never commit the real key to source control.
FIELD_ENCRYPTION_KEY = os.getenv(
    'FIELD_ENCRYPTION_KEY',
    'CHANGE-ME-generate-with-Fernet.generate_key()',
)

# ---------------------------------------------------------------------------
# Email Backend
# ---------------------------------------------------------------------------
# In development, emails are printed to the console.
# In production, set EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
# and fill in the SMTP_* env vars below.
EMAIL_BACKEND = os.getenv(
    'EMAIL_BACKEND',
    'django.core.mail.backends.console.EmailBackend',
)
EMAIL_HOST      = os.getenv('SMTP_HOST',     'smtp.gmail.com')
EMAIL_PORT      = int(os.getenv('SMTP_PORT', '587'))
EMAIL_USE_TLS   = os.getenv('SMTP_TLS', 'True').lower() in ('true', '1', 'yes')
EMAIL_HOST_USER = os.getenv('SMTP_USER', '')
EMAIL_HOST_PASSWORD = os.getenv('SMTP_PASSWORD', '')
DEFAULT_FROM_EMAIL  = os.getenv('DEFAULT_FROM_EMAIL', 'CoreSetu <noreply@coresetu.in>')
