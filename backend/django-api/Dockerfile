FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc libpq-dev && \
    rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Provide a build-time dummy encryption key so collectstatic can import Django apps.
# The real key is injected at runtime via env_file in docker-compose.yml.
ARG FIELD_ENCRYPTION_KEY=Oe9NwzBB8Eex-x3X8FBi7XyxNCbSVpe93JZTkmRUOiw=
ENV FIELD_ENCRYPTION_KEY=${FIELD_ENCRYPTION_KEY}

RUN python manage.py collectstatic --noinput || true

EXPOSE 4000

CMD ["daphne", "-b", "0.0.0.0", "-p", "4000", "coresetu.asgi:application"]
