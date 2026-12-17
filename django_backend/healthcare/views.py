from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Doctor, Patient, PatientDoctorMapping
from .permissions import IsPatientOwner
from .serializers import (
    DoctorSerializer,
    PatientDoctorMappingSerializer,
    PatientSerializer,
)


class PatientListCreateView(generics.ListCreateAPIView):
    serializer_class = PatientSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return Patient.objects.filter(created_by=self.request.user)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class PatientDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PatientSerializer
    permission_classes = (permissions.IsAuthenticated, IsPatientOwner)
    queryset = Patient.objects.all()


class DoctorListCreateView(generics.ListCreateAPIView):
    serializer_class = DoctorSerializer
    permission_classes = (permissions.IsAuthenticated,)
    queryset = Doctor.objects.all()

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class DoctorDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = DoctorSerializer
    permission_classes = (permissions.IsAuthenticated,)
    queryset = Doctor.objects.all()


class MappingListCreateView(generics.ListCreateAPIView):
    serializer_class = PatientDoctorMappingSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return PatientDoctorMapping.objects.select_related('patient', 'doctor').filter(
            patient__created_by=self.request.user
        )

    def perform_create(self, serializer):
        serializer.save(assigned_by=self.request.user)


class MappingDetailOrByPatientView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request, pk):
        """GET /api/mappings/<patient_id>/ - Get all doctors assigned to a patient."""
        patient = get_object_or_404(Patient, pk=pk)
        if patient.created_by != request.user:
            raise PermissionDenied(
                'You do not have permission to view mappings for this patient.'
            )
        mappings = PatientDoctorMapping.objects.select_related('doctor').filter(
            patient=patient
        )
        serializer = PatientDoctorMappingSerializer(mappings, many=True)
        return Response(
            {
                'patient_id': patient.id,
                'patient_name': patient.name,
                'assigned_doctors': serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    def delete(self, request, pk):
        """DELETE /api/mappings/<id>/ - Remove a doctor from a patient."""
        mapping = get_object_or_404(
            PatientDoctorMapping.objects.select_related('patient'),
            pk=pk,
        )
        if mapping.patient.created_by != request.user:
            raise PermissionDenied(
                'You do not have permission to remove this mapping.'
            )
        mapping.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
