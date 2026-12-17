export interface ValidationFailure {
  ok: false;
  message: string;
  errors: Record<string, string>;
}

export interface ValidationSuccess<T> {
  ok: true;
  data: T;
}

export type ValidationResult<T> = ValidationSuccess<T> | ValidationFailure;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_GENDERS = new Set(['Male', 'Female', 'Other']);

export function parsePositiveIntId(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
    const num = Number.parseInt(raw.trim(), 10);
    return Number.isSafeInteger(num) && num > 0 ? num : null;
  }
  return null;
}

export function validateRegisterInput(
  body: unknown,
): ValidationResult<{ name: string; email: string; password: string }> {
  const obj = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  const email = typeof obj.email === 'string' ? obj.email.trim().toLowerCase() : '';
  const password = typeof obj.password === 'string' ? obj.password : '';

  if (name.length < 2 || name.length > 150) {
    errors.name = 'Name must be between 2 and 150 characters.';
  }
  if (!EMAIL_RE.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, message: 'Validation failed.', errors };
  }
  return { ok: true, data: { name, email, password } };
}

export function validateLoginInput(
  body: unknown,
): ValidationResult<{ email: string; password: string }> {
  const obj = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const email = typeof obj.email === 'string' ? obj.email.trim().toLowerCase() : '';
  const password = typeof obj.password === 'string' ? obj.password : '';

  if (!EMAIL_RE.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!password) {
    errors.password = 'Password is required.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, message: 'Validation failed.', errors };
  }
  return { ok: true, data: { email, password } };
}

export function validateProfileUpdateInput(
  body: unknown,
): ValidationResult<{ name: string }> {
  const obj = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';

  if (name.length < 2 || name.length > 150) {
    return {
      ok: false,
      message: 'Validation failed.',
      errors: { name: 'Name must be between 2 and 150 characters.' },
    };
  }
  return { ok: true, data: { name } };
}

export interface PatientInput {
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  email: string | null;
  phone: string;
  address: string;
  bloodGroup: string | null;
  medicalHistory: string | null;
}

export function validatePatientInput(body: unknown): ValidationResult<PatientInput> {
  const obj = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  const rawAge = obj.age;
  const age =
    typeof rawAge === 'number'
      ? rawAge
      : typeof rawAge === 'string' && rawAge.trim() !== ''
        ? Number(rawAge)
        : Number.NaN;
  const genderRaw = typeof obj.gender === 'string' ? obj.gender.trim() : '';
  const gender =
    genderRaw.toLowerCase() === 'male'
      ? 'Male'
      : genderRaw.toLowerCase() === 'female'
        ? 'Female'
        : genderRaw.toLowerCase() === 'other'
          ? 'Other'
          : genderRaw;
  if (obj.email !== undefined && obj.email !== null && typeof obj.email !== 'string') {
    errors.email = 'Email must be a string.';
  }
  const emailRaw = typeof obj.email === 'string' ? obj.email.trim().toLowerCase() : '';
  const phone = typeof obj.phone === 'string' ? obj.phone.trim() : '';
  const address = typeof obj.address === 'string' ? obj.address.trim() : '';
  const rawBloodInput = obj.bloodGroup !== undefined ? obj.bloodGroup : obj.blood_group;
  if (rawBloodInput !== undefined && rawBloodInput !== null && typeof rawBloodInput !== 'string') {
    errors.blood_group = 'Blood group must be a string.';
  }
  const bloodRaw = typeof rawBloodInput === 'string' ? rawBloodInput.trim() : '';
  const rawHistoryInput =
    obj.medicalHistory !== undefined ? obj.medicalHistory : obj.medical_history;
  if (
    rawHistoryInput !== undefined &&
    rawHistoryInput !== null &&
    typeof rawHistoryInput !== 'string'
  ) {
    errors.medical_history = 'Medical history must be a string.';
  }
  const historyRaw = typeof rawHistoryInput === 'string' ? rawHistoryInput.trim() : '';

  if (name.length < 2 || name.length > 150) {
    errors.name = 'Patient name must be between 2 and 150 characters.';
  }
  if (!Number.isInteger(age) || age < 0 || age > 150) {
    errors.age = 'Age must be a whole number between 0 and 150.';
  }
  if (!VALID_GENDERS.has(gender)) {
    errors.gender = 'Gender must be Male, Female, or Other.';
  }
  if (emailRaw && !EMAIL_RE.test(emailRaw)) {
    errors.email = 'Enter a valid email address.';
  }
  if (phone.length < 5 || phone.length > 32) {
    errors.phone = 'Phone number must be between 5 and 32 characters.';
  }
  if (address.length < 3 || address.length > 500) {
    errors.address = 'Address must be at least 3 characters.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, message: 'Patient validation failed.', errors };
  }

  return {
    ok: true,
    data: {
      name,
      age,
      gender: gender as 'Male' | 'Female' | 'Other',
      email: emailRaw || null,
      phone,
      address,
      bloodGroup: bloodRaw || null,
      medicalHistory: historyRaw || null,
    },
  };
}

export interface DoctorInput {
  name: string;
  email: string;
  phone: string;
  specialization: string;
  licenseNumber: string;
  experienceYears: number;
  hospitalName: string | null;
}

export function validateDoctorInput(body: unknown): ValidationResult<DoctorInput> {
  const obj = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  const email = typeof obj.email === 'string' ? obj.email.trim().toLowerCase() : '';
  const phone = typeof obj.phone === 'string' ? obj.phone.trim() : '';
  const specialization =
    typeof obj.specialization === 'string' ? obj.specialization.trim() : '';
  const licenseRaw =
    typeof obj.licenseNumber === 'string'
      ? obj.licenseNumber.trim().toUpperCase()
      : typeof obj.license_number === 'string'
        ? obj.license_number.trim().toUpperCase()
        : '';
  const rawExp = obj.experienceYears ?? obj.experience_years ?? 0;
  const experienceYears =
    typeof rawExp === 'number'
      ? rawExp
      : typeof rawExp === 'string' && rawExp.trim() !== ''
        ? Number(rawExp)
        : 0;
  const rawHospitalInput =
    obj.hospitalName !== undefined ? obj.hospitalName : obj.hospital_name;
  if (
    rawHospitalInput !== undefined &&
    rawHospitalInput !== null &&
    typeof rawHospitalInput !== 'string'
  ) {
    errors.hospital_name = 'Hospital name must be a string.';
  }
  const hospitalRaw = typeof rawHospitalInput === 'string' ? rawHospitalInput.trim() : '';

  if (name.length < 2 || name.length > 150) {
    errors.name = 'Doctor name must be between 2 and 150 characters.';
  }
  if (!EMAIL_RE.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (phone.length < 5 || phone.length > 32) {
    errors.phone = 'Phone number must be between 5 and 32 characters.';
  }
  if (specialization.length < 2 || specialization.length > 120) {
    errors.specialization = 'Specialization is required.';
  }
  if (licenseRaw.length < 2 || licenseRaw.length > 64) {
    errors.license_number = 'Medical license number is required.';
  }
  if (!Number.isInteger(experienceYears) || experienceYears < 0 || experienceYears > 80) {
    errors.experience_years = 'Experience years must be between 0 and 80.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, message: 'Doctor validation failed.', errors };
  }

  return {
    ok: true,
    data: {
      name,
      email,
      phone,
      specialization,
      licenseNumber: licenseRaw,
      experienceYears,
      hospitalName: hospitalRaw || null,
    },
  };
}

export function validateMappingInput(
  body: unknown,
): ValidationResult<{ patientId: number; doctorId: number; notes: string | null }> {
  const obj = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const patientId = parsePositiveIntId(obj.patientId ?? obj.patient_id ?? obj.patient);
  const doctorId = parsePositiveIntId(obj.doctorId ?? obj.doctor_id ?? obj.doctor);
  const notes = typeof obj.notes === 'string' ? obj.notes.trim() : '';

  if (!patientId) {
    errors.patient_id = 'A valid positive patient ID is required.';
  }
  if (!doctorId) {
    errors.doctor_id = 'A valid positive doctor ID is required.';
  }

  if (Object.keys(errors).length > 0 || !patientId || !doctorId) {
    return { ok: false, message: 'Mapping validation failed.', errors };
  }

  return {
    ok: true,
    data: {
      patientId,
      doctorId,
      notes: notes || null,
    },
  };
}
