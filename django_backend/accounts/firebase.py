import os
import jwt
from django.db import IntegrityError
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication
from .models import User

PROJECT = os.getenv('FIREBASE_PROJECT_ID') or os.getenv('VITE_FIREBASE_PROJECT_ID') or 'isometric-circlet-t07pf'
KEYS = jwt.PyJWKClient('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com', timeout=5)


class BearerAuthentication(JWTAuthentication):
    def authenticate(self, request):
        header = self.get_header(request)
        raw = self.get_raw_token(header) if header else None
        if not raw:
            return None
        try:
            if jwt.get_unverified_header(raw).get('alg') != 'RS256':
                return super().authenticate(request)
            key = KEYS.get_signing_key_from_jwt(raw)
            claims = jwt.decode(raw, key.key, algorithms=['RS256'], audience=PROJECT,
                                issuer='https://securetoken.google.com/' + PROJECT,
                                options={'require': ['sub', 'iat', 'exp', 'auth_time', 'email']})
            if not claims.get('email_verified') or not claims['sub']:
                raise AuthenticationFailed('Verified Google account required.')
            user, _ = User.identities.get_or_create(
                uid=claims['sub'], auth_provider='firebase',
                defaults={'name': claims.get('name') or claims['email'].split('@')[0],
                          'email': claims['email']})
            return user, claims
        except (jwt.PyJWTError, IntegrityError, ValueError) as exc:
            raise AuthenticationFailed('Invalid Google sign-in.') from exc
