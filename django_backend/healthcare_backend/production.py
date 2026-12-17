from urllib.parse import urlsplit, unquote
from .settings import *

DEBUG = False
SHARED_DATABASE = True
SECRET_KEY = os.environ['JWT_SECRET'].strip()
if len(SECRET_KEY) < 32:
    raise ValueError('Set a strong JWT_SECRET')
ALLOWED_HOSTS += ['carepulse-kappa-sandy.vercel.app', os.getenv('VERCEL_URL', 'localhost')]
url = urlsplit(os.environ['DATABASE_URL'].strip().strip('"').strip("'"))
DATABASES['default'].update(
    NAME=unquote(url.path[1:] or 'postgres'), USER=unquote(url.username),
    PASSWORD=unquote(url.password or ''), HOST=url.hostname, PORT=url.port or 5432,
    DISABLE_SERVER_SIDE_CURSORS=True,
    OPTIONS={'sslmode': 'verify-full', 'sslrootcert': str(BASE_DIR / 'supabase.pem'),
             'connect_timeout': 8},
)
REST_FRAMEWORK.update(
    DEFAULT_RENDERER_CLASSES=['rest_framework.renderers.JSONRenderer'],
    DEFAULT_AUTHENTICATION_CLASSES=['accounts.firebase.BearerAuthentication'],
)
USE_TZ = False  # Existing public tables store UTC timestamps without time zone.
