import type {
  AuthUser,
  Doctor,
  MappingRecord,
  Patient,
  PatientMappingsResponse,
} from '../types/healthcare.ts';

export class ApiError extends Error {
  status: number;
  details?: Record<string, string>;

  constructor(message: string, status: number, details?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

// Django uses snake_case while the workspace also supports the local Node API.
function workspaceRecord(row: Record<string, unknown>) {
  const result: Record<string, unknown> = {};
  const camel = (key: string) => key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
  for (const [key, value] of Object.entries(row)) {
    result[camel(key)] = value;
  }
  if ('created_by' in row) result.createdById = row.created_by;
  if ('doctor_details' in row) {
    result.doctorId = row.doctor;
    result.patientId = row.patient;
    for (const [key, value] of Object.entries(row.doctor_details as Record<string, unknown>)) {
      result[camel('doctor_' + key)] = value;
    }
  }
  return result;
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url.replace(/\/$/, ""), { ...options, headers });
  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = { error: text };
    }
  }

  if (!res.ok) {
    const fields = Object.fromEntries(Object.entries(parsed)
      .filter(([, value]) => Array.isArray(value))
      .map(([key, value]) => [key, String(value)]));
    const message = String(parsed.error ?? parsed.detail ?? Object.values(fields)[0]
      ?? `Request failed with status ${res.status}`);
    throw new ApiError(message, res.status, (parsed.details ?? fields) as Record<string, string>);
  }

  if (Array.isArray(parsed)) return parsed.map(workspaceRecord) as T;
  if (Array.isArray(parsed.assigned_doctors)) {
    parsed.assigned_doctors = parsed.assigned_doctors.map(workspaceRecord);
  } else if ('id' in parsed) {
    return workspaceRecord(parsed) as T;
  }
  return parsed as unknown as T;
}

export interface AuthResponse {
  user: AuthUser;
  access: string;
  refresh: string;
}

export function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/register/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/login/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentUser(token: string): Promise<{ user: AuthUser }> {
  return requestJson<{ user: AuthUser }>('/api/auth/me/', { method: 'GET' }, token);
}

export function updateCurrentUserProfile(
  token: string,
  payload: { name: string },
): Promise<{ user: AuthUser }> {
  return requestJson<{ user: AuthUser }>(
    '/api/auth/me/',
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    token,
  );
}

export function fetchPatients(token: string): Promise<Patient[]> {
  return requestJson<Patient[]>('/api/patients/', { method: 'GET' }, token);
}

export function createPatientRecord(
  token: string,
  payload: {
    name: string;
    age: number;
    gender: string;
    email?: string;
    phone: string;
    address: string;
    blood_group?: string;
    medical_history?: string;
  },
): Promise<Patient> {
  return requestJson<Patient>(
    '/api/patients/',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token,
  );
}

export function updatePatientRecord(
  token: string,
  id: number,
  payload: {
    name: string;
    age: number;
    gender: string;
    email?: string;
    phone: string;
    address: string;
    blood_group?: string;
    medical_history?: string;
  },
): Promise<Patient> {
  return requestJson<Patient>(
    `/api/patients/${id}/`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    token,
  );
}

export function deletePatientRecord(token: string, id: number): Promise<void> {
  return requestJson<void>(`/api/patients/${id}/`, { method: 'DELETE' }, token);
}

export function fetchDoctors(token: string): Promise<Doctor[]> {
  return requestJson<Doctor[]>('/api/doctors/', { method: 'GET' }, token);
}

export function createDoctorRecord(
  token: string,
  payload: {
    name: string;
    email: string;
    phone: string;
    specialization: string;
    license_number: string;
    experience_years: number;
    hospital_name?: string;
  },
): Promise<Doctor> {
  return requestJson<Doctor>(
    '/api/doctors/',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token,
  );
}

export function updateDoctorRecord(
  token: string,
  id: number,
  payload: {
    name: string;
    email: string;
    phone: string;
    specialization: string;
    license_number: string;
    experience_years: number;
    hospital_name?: string;
  },
): Promise<Doctor> {
  return requestJson<Doctor>(
    `/api/doctors/${id}/`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    token,
  );
}

export function deleteDoctorRecord(token: string, id: number): Promise<void> {
  return requestJson<void>(`/api/doctors/${id}/`, { method: 'DELETE' }, token);
}

export function fetchMappings(token: string): Promise<MappingRecord[]> {
  return requestJson<MappingRecord[]>('/api/mappings/', { method: 'GET' }, token);
}

export function fetchPatientMappings(
  token: string,
  patientId: number,
): Promise<PatientMappingsResponse> {
  return requestJson<PatientMappingsResponse>(
    `/api/mappings/${patientId}/`,
    { method: 'GET' },
    token,
  );
}

export function createMappingRecord(
  token: string,
  payload: {
    patient_id: number;
    doctor_id: number;
    notes?: string;
  },
): Promise<{ id: number; patientId: number; doctorId: number; notes: string | null }> {
  return requestJson(
    '/api/mappings/',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token,
  );
}

export function deleteMappingRecord(token: string, id: number): Promise<void> {
  return requestJson<void>(`/api/mappings/${id}/`, { method: 'DELETE' }, token);
}
