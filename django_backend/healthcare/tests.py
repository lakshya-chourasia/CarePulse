from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class HealthcareApiTests(APITestCase):
    def test_full_assignment_api_surface_and_permissions(self):
        # Unauthenticated requests must be rejected
        unauth_patients = self.client.get('/api/patients/')
        self.assertEqual(unauth_patients.status_code, status.HTTP_401_UNAUTHORIZED)

        # 1. Register & Login
        register_res = self.client.post(
            '/api/auth/register/',
            {
                'name': 'Dr. Priya Nair',
                'email': 'priya@clinic.org',
                'password': 'StrongPassword!2026',
            },
            format='json',
        )
        self.assertEqual(register_res.status_code, status.HTTP_201_CREATED)

        bad_login = self.client.post(
            '/api/auth/login/',
            {'email': 'priya@clinic.org', 'password': 'WrongPassword'},
            format='json',
        )
        self.assertEqual(bad_login.status_code, status.HTTP_401_UNAUTHORIZED)

        login_res = self.client.post(
            '/api/auth/login/',
            {'email': 'priya@clinic.org', 'password': 'StrongPassword!2026'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        token = login_res.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

        # 2. Patient CRUD
        patient_res = self.client.post(
            '/api/patients/',
            {
                'name': 'Aarav Mehta',
                'age': 34,
                'gender': 'Male',
                'phone': '+1-555-0142',
                'address': '42 Cedar Ave',
                'blood_group': 'O+',
            },
            format='json',
        )
        self.assertEqual(patient_res.status_code, status.HTTP_201_CREATED)
        patient_id = patient_res.data['id']

        self.assertEqual(len(self.client.get('/api/patients/').data), 1)
        self.assertEqual(
            self.client.get(f'/api/patients/{patient_id}/').status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            self.client.put(
                f'/api/patients/{patient_id}/',
                {
                    'name': 'Aarav Mehta',
                    'age': 35,
                    'gender': 'Male',
                    'phone': '+1-555-0142',
                    'address': '42 Cedar Ave, Suite 2',
                    'blood_group': 'O+',
                },
                format='json',
            ).data['age'],
            35,
        )

        # 3. Doctor CRUD
        doctor_res = self.client.post(
            '/api/doctors/',
            {
                'name': 'Dr. Elena Rostova',
                'email': 'elena.rostova@hospital.org',
                'phone': '+1-555-0199',
                'specialization': 'Cardiology',
                'license_number': 'MD-44821',
                'experience_years': 12,
            },
            format='json',
        )
        self.assertEqual(doctor_res.status_code, status.HTTP_201_CREATED)
        doctor_id = doctor_res.data['id']

        self.assertEqual(len(self.client.get('/api/doctors/').data), 1)
        self.assertEqual(
            self.client.get(f'/api/doctors/{doctor_id}/').status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            self.client.put(
                f'/api/doctors/{doctor_id}/',
                {
                    'name': 'Dr. Elena Rostova',
                    'email': 'elena.rostova@hospital.org',
                    'phone': '+1-555-0199',
                    'specialization': 'Interventional Cardiology',
                    'license_number': 'MD-44821',
                    'experience_years': 13,
                },
                format='json',
            ).data['experience_years'],
            13,
        )

        # 4. Patient-Doctor Mappings (accepts both patient/doctor and patient_id/doctor_id)
        mapping_res = self.client.post(
            '/api/mappings/',
            {'patient_id': patient_id, 'doctor_id': doctor_id, 'notes': 'Annual cardiac checkup'},
            format='json',
        )
        self.assertEqual(mapping_res.status_code, status.HTTP_201_CREATED)
        mapping_id = mapping_res.data['id']

        self.assertEqual(len(self.client.get('/api/mappings/').data), 1)

        by_patient = self.client.get(f'/api/mappings/{patient_id}/')
        self.assertEqual(by_patient.status_code, status.HTTP_200_OK)
        self.assertEqual(len(by_patient.data['assigned_doctors']), 1)

        # Cross-user isolation check
        other_reg = self.client.post(
            '/api/auth/register/',
            {
                'name': 'Dr. Other User',
                'email': 'other@clinic.org',
                'password': 'OtherPassword!2026',
            },
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {other_reg.data['access']}")
        self.assertEqual(
            self.client.get(f'/api/patients/{patient_id}/').status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.get(f'/api/mappings/{patient_id}/').status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Switch back to owner to delete mapping, patient, and doctor
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        self.assertEqual(
            self.client.delete(f'/api/mappings/{mapping_id}/').status_code,
            status.HTTP_204_NO_CONTENT,
        )
        self.assertEqual(
            self.client.delete(f'/api/patients/{patient_id}/').status_code,
            status.HTTP_204_NO_CONTENT,
        )
        self.assertEqual(
            self.client.delete(f'/api/doctors/{doctor_id}/').status_code,
            status.HTTP_204_NO_CONTENT,
        )
