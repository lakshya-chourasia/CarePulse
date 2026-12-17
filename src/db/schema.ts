import { relations } from 'drizzle-orm';
import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    passwordHash: text('password_hash'),
    authProvider: text('auth_provider').notNull().default('jwt'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('unique_email_provider_idx').on(table.email, table.authProvider),
  ],
);

export const patients = pgTable('patients', {
  id: serial('id').primaryKey(),
  createdById: integer('created_by_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  age: integer('age').notNull(),
  gender: text('gender').notNull(),
  email: text('email'),
  phone: text('phone').notNull(),
  address: text('address').notNull(),
  bloodGroup: text('blood_group'),
  medicalHistory: text('medical_history'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const doctors = pgTable('doctors', {
  id: serial('id').primaryKey(),
  createdById: integer('created_by_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull(),
  specialization: text('specialization').notNull(),
  licenseNumber: text('license_number').notNull().unique(),
  experienceYears: integer('experience_years').notNull().default(0),
  hospitalName: text('hospital_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const patientDoctorMappings = pgTable(
  'patient_doctor_mappings',
  {
    id: serial('id').primaryKey(),
    patientId: integer('patient_id')
      .references(() => patients.id, { onDelete: 'cascade' })
      .notNull(),
    doctorId: integer('doctor_id')
      .references(() => doctors.id, { onDelete: 'cascade' })
      .notNull(),
    assignedById: integer('assigned_by_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    notes: text('notes'),
    assignedAt: timestamp('assigned_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('unique_patient_doctor_idx').on(table.patientId, table.doctorId),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  patients: many(patients),
  doctors: many(doctors),
}));

export const patientsRelations = relations(patients, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [patients.createdById],
    references: [users.id],
  }),
  mappings: many(patientDoctorMappings),
}));

export const doctorsRelations = relations(doctors, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [doctors.createdById],
    references: [users.id],
  }),
  mappings: many(patientDoctorMappings),
}));

export const patientDoctorMappingsRelations = relations(
  patientDoctorMappings,
  ({ one }) => ({
    patient: one(patients, {
      fields: [patientDoctorMappings.patientId],
      references: [patients.id],
    }),
    doctor: one(doctors, {
      fields: [patientDoctorMappings.doctorId],
      references: [doctors.id],
    }),
    assignedBy: one(users, {
      fields: [patientDoctorMappings.assignedById],
      references: [users.id],
    }),
  }),
);
