export interface AuthUser {
  id: number;
  uid?: string;
  name: string;
  email: string;
  authProvider?: string;
  created_at?: string;
}

export interface Patient {
  id: number;
  createdById: number;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  email: string | null;
  phone: string;
  address: string;
  bloodGroup: string | null;
  medicalHistory: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Doctor {
  id: number;
  createdById: number | null;
  name: string;
  email: string;
  phone: string;
  specialization: string;
  licenseNumber: string;
  experienceYears: number;
  hospitalName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MappingRecord {
  id: number;
  patientId: number;
  doctorId: number;
  notes: string | null;
  assignedAt: string;
  patientName: string;
  patientAge: number;
  patientGender: string;
  doctorName: string;
  doctorSpecialization: string;
  doctorEmail: string;
  doctorLicenseNumber: string;
}

export interface PatientAssignedDoctor {
  id: number;
  patientId: number;
  doctorId: number;
  notes: string | null;
  assignedAt: string;
  doctorName: string;
  doctorSpecialization: string;
  doctorEmail: string;
  doctorPhone: string;
  doctorLicenseNumber: string;
  doctorExperienceYears: number;
  doctorHospitalName: string | null;
}

export interface PatientMappingsResponse {
  patient_id: number;
  patient_name: string;
  assigned_doctors: PatientAssignedDoctor[];
}

export interface DjangoSourceFile {
  path: string;
  content: string;
}

export type WorkspaceTab =
  | 'patients'
  | 'doctors'
  | 'mappings'
  | 'api-client'
  | 'django-source'
  | 'profile';
