import urllib.parse

from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.tokens import AccessToken

from apps.users.models import User


@database_sync_to_async
def get_user_from_token(token_key):
    try:
        access_token = AccessToken(token_key)
        # Check standard SimpleJWT user_id field, or Custom attributes like id/sub
        user_id = access_token.get('user_id') or access_token.get('id') or access_token.get('sub')
        if user_id:
            return User.objects.get(id=user_id)
        return AnonymousUser()
    except Exception:
        return AnonymousUser()


class JWTAuthMiddleware:
    """
    Custom middleware that takes a token from the query string and authenticates via PyJWT/SimpleJWT.
    """
    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        query_string = scope.get('query_string', b'').decode('utf-8')
        parsed_query = urllib.parse.parse_qs(query_string)
        token = parsed_query.get('token', [None])[0]

        if token:
            scope['user'] = await get_user_from_token(token)
        else:
            scope['user'] = AnonymousUser()

        return await self.inner(scope, receive, send)
