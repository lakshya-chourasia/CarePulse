import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'django_backend'))
os.environ['DJANGO_SETTINGS_MODULE'] = 'healthcare_backend.production'
from healthcare_backend.wsgi import application as django_application


# Vercel strips trailing slashes. Restore DRF paths without redirecting POST/PUT.


def app(environ, start_response):
    path = environ['PATH_INFO']
    if path.startswith('/api/') and not path.endswith('/'):
        environ['PATH_INFO'] = path + '/'
    return django_application(environ, start_response)
