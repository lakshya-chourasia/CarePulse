# Healthcare Backend (Django + DRF + PostgreSQL + SimpleJWT)

Complete Django REST Framework backend implementing JWT authentication, patient and doctor CRUD APIs, and patient-doctor mappings backed by PostgreSQL.

## Local Setup

```bash
cd django_backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py makemigrations
python manage.py migrate
python manage.py test
python manage.py runserver
```

## Environment Variables (`.env`)

- `DJANGO_SECRET_KEY` — Django cryptographic signing key
- `DEBUG` — `True` or `False`
- `ALLOWED_HOSTS` — Comma-separated hostnames (e.g. `localhost,127.0.0.1`)
- `CORS_ALLOWED_ORIGINS` — Comma-separated allowed browser origins (e.g. `http://localhost:3000,http://127.0.0.1:3000`)
- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT` — PostgreSQL connection settings

## Implemented Endpoints

All patient, doctor, and mapping endpoints require `Authorization: Bearer <access_token>` obtained from `/api/auth/register/` or `/api/auth/login/`.

### 1. Authentication
- `POST /api/auth/register/` — Register a new user (`name`, `email`, `password`). Returns `201 Created` with `user`, `access`, and `refresh` JWT tokens.
- `POST /api/auth/login/` — Authenticate (`email`, `password`). Returns `200 OK` with `user`, `access`, and `refresh` JWT tokens, or `401 Unauthorized` for invalid credentials.

### 2. Patients (Authenticated & Owner-Scoped)
- `POST /api/patients/` — Add a new patient (`name`, `age`, `gender`, `phone`, `address`, optional `email`, `blood_group`, `medical_history`).
- `GET /api/patients/` — Retrieve all patients created by the authenticated user.
- `GET /api/patients/<id>/` — Retrieve specific patient details (`403 Forbidden` if owned by another user, `404 Not Found` if missing).
- `PUT /api/patients/<id>/` — Update patient details (owner only).
- `DELETE /api/patients/<id>/` — Delete a patient record (owner only, returns `204 No Content`).

### 3. Doctors (Authenticated)
- `POST /api/doctors/` — Add a new doctor (`name`, `email`, `phone`, `specialization`, `license_number`, `experience_years`, optional `hospital_name`).
- `GET /api/doctors/` — Retrieve all doctors.
- `GET /api/doctors/<id>/` — Retrieve specific doctor details.
- `PUT /api/doctors/<id>/` — Update doctor details.
- `DELETE /api/doctors/<id>/` — Delete a doctor record (`204 No Content`).

### 4. Patient-Doctor Mappings (Authenticated & Patient-Owner-Scoped)
- `POST /api/mappings/` — Assign a doctor to a patient (`patient` or `patient_id`, `doctor` or `doctor_id`, optional `notes`). Enforces patient ownership (`403 Forbidden`) and prevents duplicate assignments.
- `GET /api/mappings/` — Retrieve all patient-doctor mappings for the authenticated user's patients.
- `GET /api/mappings/<patient_id>/` — Get all doctors assigned to a specific patient (`{ patient_id, patient_name, assigned_doctors }`).
- `DELETE /api/mappings/<id>/` — Remove a doctor from a patient by mapping ID (`204 No Content`).
