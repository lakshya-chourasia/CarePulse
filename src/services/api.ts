import type {
  AuthUser,
  DjangoSourceFile,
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
    const message =
      typeof parsed.error === 'string'
        ? parsed.error
        : `Request failed with status ${res.status}`;
    const details =
      parsed.details && typeof parsed.details === 'object'
        ? (parsed.details as Record<string, string>)
        : undefined;
    throw new ApiError(message, res.status, details);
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

export function fetchDjangoSourceFiles(): Promise<{ files: DjangoSourceFile[] }> {
  return requestJson<{ files: DjangoSourceFile[] }>('/api/django-files/', {
    method: 'GET',
  });
}

export async function runRawApiRequest(
  method: string,
  url: string,
  bodyText: string,
  token: string | null,
): Promise<{
  status: number;
  statusText: string;
  durationMs: number;
  body: string;
}> {
  const start = performance.now();
  const headers = new Headers();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const hasBody = method !== 'GET' && method !== 'DELETE' && bodyText.trim().length > 0;
  if (hasBody) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url.replace(/\/$/, ""), {
    method,
    headers,
    body: hasBody ? bodyText : undefined,
  });
  const durationMs = Math.round(performance.now() - start);
  const rawText = await res.text();
  let formatted = rawText;
  if (rawText) {
    try {
      formatted = JSON.stringify(JSON.parse(rawText), null, 2);
    } catch {
      formatted = rawText;
    }
  } else {
    formatted = '(No response body)';
  }

  return {
    status: res.status,
    statusText: res.statusText,
    durationMs,
    body: formatted,
  };
}
