from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied

from .models import Doctor, Patient, PatientDoctorMapping


class PatientSerializer(serializers.ModelSerializer):
    created_by = serializers.ReadOnlyField(source='created_by.id')

    class Meta:
        model = Patient
        fields = (
            'id',
            'created_by',
            'name',
            'age',
            'gender',
            'email',
            'phone',
            'address',
            'blood_group',
            'medical_history',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'created_by', 'created_at', 'updated_at')

    def validate_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2 or len(cleaned) > 150:
            raise serializers.ValidationError('Patient name must be between 2 and 150 characters.')
        return cleaned

    def validate_age(self, value):
        if value < 0 or value > 150:
            raise serializers.ValidationError('Age must be between 0 and 150.')
        return value

    def validate_phone(self, value):
        cleaned = value.strip()
        if len(cleaned) < 5 or len(cleaned) > 32:
            raise serializers.ValidationError('Phone number must be between 5 and 32 characters.')
        return cleaned

    def validate_address(self, value):
        cleaned = value.strip()
        if len(cleaned) < 3 or len(cleaned) > 500:
            raise serializers.ValidationError('Address must be at least 3 characters.')
        return cleaned


class DoctorSerializer(serializers.ModelSerializer):
    created_by = serializers.ReadOnlyField(source='created_by.id')

    class Meta:
        model = Doctor
        fields = (
            'id',
            'created_by',
            'name',
            'email',
            'phone',
            'specialization',
            'license_number',
            'experience_years',
            'hospital_name',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'created_by', 'created_at', 'updated_at')

    def validate_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2 or len(cleaned) > 150:
            raise serializers.ValidationError('Doctor name must be between 2 and 150 characters.')
        return cleaned

    def validate_email(self, value):
        return value.strip().lower()

    def validate_phone(self, value):
        cleaned = value.strip()
        if len(cleaned) < 5 or len(cleaned) > 32:
            raise serializers.ValidationError('Phone number must be between 5 and 32 characters.')
        return cleaned

    def validate_specialization(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2 or len(cleaned) > 120:
            raise serializers.ValidationError('Specialization is required.')
        return cleaned

    def validate_license_number(self, value):
        cleaned = value.strip().upper()
        if len(cleaned) < 2 or len(cleaned) > 64:
            raise serializers.ValidationError('Medical license number is required.')
        return cleaned

    def validate_experience_years(self, value):
        if value < 0 or value > 80:
            raise serializers.ValidationError('Experience years must be between 0 and 80.')
        return value


class PatientDoctorMappingSerializer(serializers.ModelSerializer):
    patient_age = serializers.ReadOnlyField(source='patient.age')
    patient_gender = serializers.ReadOnlyField(source='patient.gender')
    patient_name = serializers.ReadOnlyField(source='patient.name')
    doctor_name = serializers.ReadOnlyField(source='doctor.name')
    doctor_specialization = serializers.ReadOnlyField(source='doctor.specialization')
    doctor_details = DoctorSerializer(source='doctor', read_only=True)

    class Meta:
        model = PatientDoctorMapping
        fields = (
            'id',
            'patient',
            'doctor',
            'patient_name', 'patient_age', 'patient_gender',
            'doctor_name',
            'doctor_specialization',
            'doctor_details',
            'notes',
            'assigned_at',
        )
        read_only_fields = ('id', 'assigned_at')

    def to_internal_value(self, data):
        if isinstance(data, dict):
            normalized = data.copy()
            if 'patient' not in normalized and 'patient_id' in normalized:
                normalized['patient'] = normalized['patient_id']
            if 'doctor' not in normalized and 'doctor_id' in normalized:
                normalized['doctor'] = normalized['doctor_id']
            data = normalized
        return super().to_internal_value(data)

    def validate(self, attrs):
        request = self.context.get('request')
        patient = attrs.get('patient')
        doctor = attrs.get('doctor')

        if request and patient.created_by != request.user:
            raise PermissionDenied(
                'You can only assign doctors to patients you created.'
            )

        if PatientDoctorMapping.objects.filter(patient=patient, doctor=doctor).exists():
            raise serializers.ValidationError(
                'This doctor is already assigned to the selected patient.'
            )
        return attrs
