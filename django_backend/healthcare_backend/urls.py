from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('accounts.urls')),
    path('api/', include('healthcare.urls')),
]

from django.http import JsonResponse
from django.db import connection


def health(request):
    with connection.cursor() as cursor:
        cursor.execute('SELECT 1')
    return JsonResponse({'ok': True, 'runtime': 'django', 'database': connection.vendor})


urlpatterns += [path('api/health/', health), path('api/django-check', health)]
