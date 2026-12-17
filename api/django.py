import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'django_backend'))
os.environ['DJANGO_SETTINGS_MODULE'] = 'healthcare_backend.production'
from healthcare_backend.wsgi import application as app
