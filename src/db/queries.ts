import crypto from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { doctors, patientDoctorMappings, patients, users } from './schema.ts';
import type { DoctorInput, PatientInput } from '../lib/validation.ts';

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

function getPgCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null) {
    const rec = error as { code?: unknown; cause?: { code?: unknown } };
    if (typeof rec.code === 'string') return rec.code;
    if (rec.cause && typeof rec.cause.code === 'string') return rec.cause.code;
  }
  return undefined;
}

export async function createJwtUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}) {
  try {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, input.email), eq(users.authProvider, 'jwt')))
      .limit(1);

    if (existing.length > 0) {
      throw new ConflictError('A user with this email already exists.');
    }

    const uid = `jwt:${crypto.randomUUID()}`;
    const inserted = await db
      .insert(users)
      .values({
        uid,
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        authProvider: 'jwt',
      })
      .returning({
        id: users.id,
        uid: users.uid,
        name: users.name,
        email: users.email,
        authProvider: users.authProvider,
        createdAt: users.createdAt,
      });

    return inserted[0];
  } catch (error) {
    if (error instanceof ConflictError) throw error;
    if (getPgCode(error) === '23505') {
      throw new ConflictError('A user with this email already exists.');
    }
    console.error('Database createJwtUser failed:', error);
    throw new Error('Failed to register user account.', { cause: error });
  }
}

export async function findJwtUserByEmail(email: string) {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(and(eq(users.email, email), eq(users.authProvider, 'jwt')))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database findJwtUserByEmail failed:', error);
    throw new Error('Authentication lookup failed.', { cause: error });
  }
}

export async function findUserById(id: number) {
  try {
    const rows = await db
      .select({
        id: users.id,
        uid: users.uid,
        name: users.name,
        email: users.email,
        authProvider: users.authProvider,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database findUserById failed:', error);
    throw new Error('Failed to verify user record.', { cause: error });
  }
}

export async function updateUserName(id: number, name: string) {
  try {
    const rows = await db
      .update(users)
      .set({ name })
      .where(eq(users.id, id))
      .returning({
        id: users.id,
        uid: users.uid,
        name: users.name,
        email: users.email,
        authProvider: users.authProvider,
        createdAt: users.createdAt,
      });
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database updateUserName failed:', error);
    throw new Error('Failed to update profile.', { cause: error });
  }
}

export async function getOrCreateFirebaseUser(
  uid: string,
  email: string,
  name: string,
) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        name: name || email.split('@')[0] || 'Clinician',
        authProvider: 'firebase',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          name: name || email.split('@')[0] || 'Clinician',
        },
      })
      .returning({
        id: users.id,
        uid: users.uid,
        name: users.name,
        email: users.email,
        authProvider: users.authProvider,
        createdAt: users.createdAt,
      });
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', {
      cause: error,
    });
  }
}

export async function createPatient(createdById: number, data: PatientInput) {
  try {
    const rows = await db
      .insert(patients)
      .values({
        createdById,
        name: data.name,
        age: data.age,
        gender: data.gender,
        email: data.email,
        phone: data.phone,
        address: data.address,
        bloodGroup: data.bloodGroup,
        medicalHistory: data.medicalHistory,
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database createPatient failed:', error);
    throw new Error('Failed to create patient record.', { cause: error });
  }
}

export async function getPatientsByUser(userId: number) {
  try {
    return await db
      .select()
      .from(patients)
      .where(eq(patients.createdById, userId))
      .orderBy(desc(patients.createdAt));
  } catch (error) {
    console.error('Database getPatientsByUser failed:', error);
    throw new Error('Failed to retrieve patient records.', { cause: error });
  }
}

export async function getPatientById(id: number) {
  try {
    const rows = await db
      .select()
      .from(patients)
      .where(eq(patients.id, id))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database getPatientById failed:', error);
    throw new Error('Failed to retrieve patient record.', { cause: error });
  }
}

export async function updatePatient(id: number, data: PatientInput) {
  try {
    const rows = await db
      .update(patients)
      .set({
        name: data.name,
        age: data.age,
        gender: data.gender,
        email: data.email,
        phone: data.phone,
        address: data.address,
        bloodGroup: data.bloodGroup,
        medicalHistory: data.medicalHistory,
        updatedAt: new Date(),
      })
      .where(eq(patients.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database updatePatient failed:', error);
    throw new Error('Failed to update patient record.', { cause: error });
  }
}

export async function deletePatient(id: number) {
  try {
    const rows = await db
      .delete(patients)
      .where(eq(patients.id, id))
      .returning({ id: patients.id });
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database deletePatient failed:', error);
    throw new Error('Failed to delete patient record.', { cause: error });
  }
}

export async function createDoctor(createdById: number, data: DoctorInput) {
  try {
    const rows = await db
      .insert(doctors)
      .values({
        createdById,
        name: data.name,
        email: data.email,
        phone: data.phone,
        specialization: data.specialization,
        licenseNumber: data.licenseNumber,
        experienceYears: data.experienceYears,
        hospitalName: data.hospitalName,
      })
      .returning();
    return rows[0];
  } catch (error) {
    if (getPgCode(error) === '23505') {
      throw new ConflictError(
        'A doctor with this email or medical license number already exists.',
      );
    }
    console.error('Database createDoctor failed:', error);
    throw new Error('Failed to create doctor record.', { cause: error });
  }
}

export async function getAllDoctors() {
  try {
    return await db.select().from(doctors).orderBy(doctors.name);
  } catch (error) {
    console.error('Database getAllDoctors failed:', error);
    throw new Error('Failed to retrieve doctors.', { cause: error });
  }
}

export async function getDoctorById(id: number) {
  try {
    const rows = await db
      .select()
      .from(doctors)
      .where(eq(doctors.id, id))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database getDoctorById failed:', error);
    throw new Error('Failed to retrieve doctor record.', { cause: error });
  }
}

export async function updateDoctor(id: number, data: DoctorInput) {
  try {
    const rows = await db
      .update(doctors)
      .set({
        name: data.name,
        email: data.email,
        phone: data.phone,
        specialization: data.specialization,
        licenseNumber: data.licenseNumber,
        experienceYears: data.experienceYears,
        hospitalName: data.hospitalName,
        updatedAt: new Date(),
      })
      .where(eq(doctors.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    if (getPgCode(error) === '23505') {
      throw new ConflictError(
        'Another doctor already uses this email or medical license number.',
      );
    }
    console.error('Database updateDoctor failed:', error);
    throw new Error('Failed to update doctor record.', { cause: error });
  }
}

export async function deleteDoctor(id: number) {
  try {
    const rows = await db
      .delete(doctors)
      .where(eq(doctors.id, id))
      .returning({ id: doctors.id });
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database deleteDoctor failed:', error);
    throw new Error('Failed to delete doctor record.', { cause: error });
  }
}

export async function createMapping(input: {
  patientId: number;
  doctorId: number;
  assignedById: number;
  notes: string | null;
}) {
  try {
    const rows = await db
      .insert(patientDoctorMappings)
      .values({
        patientId: input.patientId,
        doctorId: input.doctorId,
        assignedById: input.assignedById,
        notes: input.notes,
      })
      .returning();
    return rows[0];
  } catch (error) {
    if (getPgCode(error) === '23505') {
      throw new ConflictError(
        'This doctor is already assigned to the selected patient.',
      );
    }
    console.error('Database createMapping failed:', error);
    throw new Error('Failed to assign doctor to patient.', { cause: error });
  }
}

export async function getAllMappingsForUser(userId: number) {
  try {
    return await db
      .select({
        id: patientDoctorMappings.id,
        patientId: patientDoctorMappings.patientId,
        doctorId: patientDoctorMappings.doctorId,
        notes: patientDoctorMappings.notes,
        assignedAt: patientDoctorMappings.assignedAt,
        patientName: patients.name,
        patientAge: patients.age,
        patientGender: patients.gender,
        doctorName: doctors.name,
        doctorSpecialization: doctors.specialization,
        doctorEmail: doctors.email,
        doctorLicenseNumber: doctors.licenseNumber,
      })
      .from(patientDoctorMappings)
      .innerJoin(patients, eq(patientDoctorMappings.patientId, patients.id))
      .innerJoin(doctors, eq(patientDoctorMappings.doctorId, doctors.id))
      .where(eq(patients.createdById, userId))
      .orderBy(desc(patientDoctorMappings.assignedAt));
  } catch (error) {
    console.error('Database getAllMappingsForUser failed:', error);
    throw new Error('Failed to retrieve patient-doctor mappings.', {
      cause: error,
    });
  }
}

export async function getMappingsByPatientId(patientId: number) {
  try {
    return await db
      .select({
        id: patientDoctorMappings.id,
        patientId: patientDoctorMappings.patientId,
        doctorId: patientDoctorMappings.doctorId,
        notes: patientDoctorMappings.notes,
        assignedAt: patientDoctorMappings.assignedAt,
        doctorName: doctors.name,
        doctorSpecialization: doctors.specialization,
        doctorEmail: doctors.email,
        doctorPhone: doctors.phone,
        doctorLicenseNumber: doctors.licenseNumber,
        doctorExperienceYears: doctors.experienceYears,
        doctorHospitalName: doctors.hospitalName,
      })
      .from(patientDoctorMappings)
      .innerJoin(doctors, eq(patientDoctorMappings.doctorId, doctors.id))
      .where(eq(patientDoctorMappings.patientId, patientId))
      .orderBy(desc(patientDoctorMappings.assignedAt));
  } catch (error) {
    console.error('Database getMappingsByPatientId failed:', error);
    throw new Error('Failed to retrieve assigned doctors for patient.', {
      cause: error,
    });
  }
}

export async function getMappingByIdWithOwner(mappingId: number) {
  try {
    const rows = await db
      .select({
        id: patientDoctorMappings.id,
        patientId: patientDoctorMappings.patientId,
        doctorId: patientDoctorMappings.doctorId,
        patientCreatedById: patients.createdById,
      })
      .from(patientDoctorMappings)
      .innerJoin(patients, eq(patientDoctorMappings.patientId, patients.id))
      .where(eq(patientDoctorMappings.id, mappingId))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database getMappingByIdWithOwner failed:', error);
    throw new Error('Failed to look up mapping record.', { cause: error });
  }
}

export async function deleteMapping(mappingId: number) {
  try {
    const rows = await db
      .delete(patientDoctorMappings)
      .where(eq(patientDoctorMappings.id, mappingId))
      .returning({ id: patientDoctorMappings.id });
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database deleteMapping failed:', error);
    throw new Error('Failed to remove doctor assignment.', { cause: error });
  }
}
