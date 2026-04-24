import os

from channels.auth import AuthMiddlewareStack
from channels.routing import ProtocolTypeRouter, URLRouter
from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'coresetu.settings')

django_asgi_app = get_asgi_application()


from apps.users.middleware import JWTAuthMiddleware


def get_websocket_application():
    from apps.messaging.routing import websocket_urlpatterns
    return JWTAuthMiddleware(URLRouter(websocket_urlpatterns))


application = ProtocolTypeRouter({
    'http': django_asgi_app,
    'websocket': get_websocket_application(),
})
