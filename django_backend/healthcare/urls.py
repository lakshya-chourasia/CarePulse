from django.urls import path

from .views import (
    DoctorDetailView,
    DoctorListCreateView,
    MappingDetailOrByPatientView,
    MappingListCreateView,
    PatientDetailView,
    PatientListCreateView,
)

urlpatterns = [
    path('patients/', PatientListCreateView.as_view(), name='patient-list-create'),
    path('patients/<int:pk>/', PatientDetailView.as_view(), name='patient-detail'),
    path('doctors/', DoctorListCreateView.as_view(), name='doctor-list-create'),
    path('doctors/<int:pk>/', DoctorDetailView.as_view(), name='doctor-detail'),
    path('mappings/', MappingListCreateView.as_view(), name='mapping-list-create'),
    path(
        'mappings/<int:pk>/',
        MappingDetailOrByPatientView.as_view(),
        name='mapping-patient-or-delete',
    ),
]
