var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server.ts
import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// src/db/queries.ts
import crypto from "node:crypto";
import { and, desc, eq } from "drizzle-orm";

// src/db/index.ts
import { drizzle } from "drizzle-orm/node-postgres";

// src/db/supabase-ca.ts
var supabase_ca_default = "-----BEGIN CERTIFICATE-----\nMIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL\nBQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l\ndyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh\nc2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow\nazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD\nYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug\nUm9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW\nQyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q\nDmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2\nGtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi\ncvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4\nO4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt\nNaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX\nuXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt\naUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU\ntVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b\nVW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6\njB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx\nCea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2\nCMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P\no/bKiIz+Fq8=\n-----END CERTIFICATE-----\n";

// src/db/index.ts
import { Pool } from "pg";

// src/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  doctors: () => doctors,
  doctorsRelations: () => doctorsRelations,
  patientDoctorMappings: () => patientDoctorMappings,
  patientDoctorMappingsRelations: () => patientDoctorMappingsRelations,
  patients: () => patients,
  patientsRelations: () => patientsRelations,
  users: () => users,
  usersRelations: () => usersRelations
});
import { relations } from "drizzle-orm";
import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex
} from "drizzle-orm/pg-core";
var users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    uid: text("uid").notNull().unique(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash"),
    authProvider: text("auth_provider").notNull().default("jwt"),
    createdAt: timestamp("created_at").defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("unique_email_provider_idx").on(table.email, table.authProvider)
  ]
);
var patients = pgTable("patients", {
  id: serial("id").primaryKey(),
  createdById: integer("created_by_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  name: text("name").notNull(),
  age: integer("age").notNull(),
  gender: text("gender").notNull(),
  email: text("email"),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  bloodGroup: text("blood_group"),
  medicalHistory: text("medical_history"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var doctors = pgTable("doctors", {
  id: serial("id").primaryKey(),
  createdById: integer("created_by_id").references(() => users.id, {
    onDelete: "set null"
  }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  specialization: text("specialization").notNull(),
  licenseNumber: text("license_number").notNull().unique(),
  experienceYears: integer("experience_years").notNull().default(0),
  hospitalName: text("hospital_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var patientDoctorMappings = pgTable(
  "patient_doctor_mappings",
  {
    id: serial("id").primaryKey(),
    patientId: integer("patient_id").references(() => patients.id, { onDelete: "cascade" }).notNull(),
    doctorId: integer("doctor_id").references(() => doctors.id, { onDelete: "cascade" }).notNull(),
    assignedById: integer("assigned_by_id").references(() => users.id, {
      onDelete: "set null"
    }),
    notes: text("notes"),
    assignedAt: timestamp("assigned_at").defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("unique_patient_doctor_idx").on(table.patientId, table.doctorId)
  ]
);
var usersRelations = relations(users, ({ many }) => ({
  patients: many(patients),
  doctors: many(doctors)
}));
var patientsRelations = relations(patients, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [patients.createdById],
    references: [users.id]
  }),
  mappings: many(patientDoctorMappings)
}));
var doctorsRelations = relations(doctors, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [doctors.createdById],
    references: [users.id]
  }),
  mappings: many(patientDoctorMappings)
}));
var patientDoctorMappingsRelations = relations(
  patientDoctorMappings,
  ({ one }) => ({
    patient: one(patients, {
      fields: [patientDoctorMappings.patientId],
      references: [patients.id]
    }),
    doctor: one(doctors, {
      fields: [patientDoctorMappings.doctorId],
      references: [doctors.id]
    }),
    assignedBy: one(users, {
      fields: [patientDoctorMappings.assignedById],
      references: [users.id]
    })
  })
);

// src/db/index.ts
var createPool = () => {
  if (!global._postgresPool) {
    const rawDbUrl = process.env["DATABASE_URL"]?.trim().replace(/^(['"])(.*)\1$/, "$2");
    let parsedUrl;
    if (rawDbUrl) {
      try {
        parsedUrl = new URL(rawDbUrl);
      } catch {
        parsedUrl = void 0;
      }
    }
    const pooled = parsedUrl?.hostname.endsWith(".pooler.supabase.com") ?? Boolean(rawDbUrl && rawDbUrl.includes(".pooler.supabase.com"));
    if (pooled && parsedUrl) {
      parsedUrl.searchParams.delete("sslmode");
    }
    const connectionString = parsedUrl ? parsedUrl.href : pooled && rawDbUrl ? rawDbUrl.replace(/([?&])sslmode=[^&]*&?/g, "$1").replace(/[?&]$/, "") : rawDbUrl || void 0;
    const poolConfig = connectionString ? {
      connectionString,
      ...pooled ? { ssl: { ca: supabase_ca_default, rejectUnauthorized: true } } : {}
    } : {
      host: process.env["SQL_HOST"],
      user: process.env["SQL_USER"],
      password: process.env["SQL_PASSWORD"],
      database: process.env["SQL_DB_NAME"]
    };
    global._postgresPool = new Pool({
      ...poolConfig,
      max: process.env["VERCEL"] ? 2 : 10,
      idleTimeoutMillis: 1e4,
      connectionTimeoutMillis: 15e3
    });
    global._postgresPool.on("error", (err) => {
      console.error("Unexpected error on idle SQL pool client:", err);
    });
  }
  return global._postgresPool;
};
var pool = createPool();
var db = drizzle(pool, { schema: schema_exports });

// src/db/queries.ts
var ConflictError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "ConflictError";
  }
};
function getPgCode(error) {
  if (typeof error === "object" && error !== null) {
    const rec = error;
    if (typeof rec.code === "string") return rec.code;
    if (rec.cause && typeof rec.cause.code === "string") return rec.cause.code;
  }
  return void 0;
}
async function createJwtUser(input) {
  try {
    const existing = await db.select({ id: users.id }).from(users).where(and(eq(users.email, input.email), eq(users.authProvider, "jwt"))).limit(1);
    if (existing.length > 0) {
      throw new ConflictError("A user with this email already exists.");
    }
    const uid = `jwt:${crypto.randomUUID()}`;
    const inserted = await db.insert(users).values({
      uid,
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      authProvider: "jwt"
    }).returning({
      id: users.id,
      uid: users.uid,
      name: users.name,
      email: users.email,
      authProvider: users.authProvider,
      createdAt: users.createdAt
    });
    return inserted[0];
  } catch (error) {
    if (error instanceof ConflictError) throw error;
    if (getPgCode(error) === "23505") {
      throw new ConflictError("A user with this email already exists.");
    }
    console.error("Database createJwtUser failed:");
    throw new Error("Failed to register user account.", { cause: error });
  }
}
async function findJwtUserByEmail(email) {
  try {
    const rows = await db.select().from(users).where(and(eq(users.email, email), eq(users.authProvider, "jwt"))).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error("Database findJwtUserByEmail failed:");
    throw new Error("Authentication lookup failed.", { cause: error });
  }
}
async function findUserById(id) {
  try {
    const rows = await db.select({
      id: users.id,
      uid: users.uid,
      name: users.name,
      email: users.email,
      authProvider: users.authProvider,
      createdAt: users.createdAt
    }).from(users).where(eq(users.id, id)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error("Database findUserById failed:");
    throw new Error("Failed to verify user record.", { cause: error });
  }
}
async function updateUserName(id, name) {
  try {
    const rows = await db.update(users).set({ name }).where(eq(users.id, id)).returning({
      id: users.id,
      uid: users.uid,
      name: users.name,
      email: users.email,
      authProvider: users.authProvider,
      createdAt: users.createdAt
    });
    return rows[0] ?? null;
  } catch (error) {
    console.error("Database updateUserName failed:");
    throw new Error("Failed to update profile.", { cause: error });
  }
}
async function getOrCreateFirebaseUser(uid, email, name) {
  try {
    const result = await db.insert(users).values({
      uid,
      email,
      name: name || email.split("@")[0] || "Clinician",
      authProvider: "firebase"
    }).onConflictDoUpdate({
      target: users.uid,
      set: {
        email,
        name: name || email.split("@")[0] || "Clinician"
      }
    }).returning({
      id: users.id,
      uid: users.uid,
      name: users.name,
      email: users.email,
      authProvider: users.authProvider,
      createdAt: users.createdAt
    });
    return result[0];
  } catch (error) {
    console.error("Database user upsert failed:");
    throw new Error("Database query failed. Please try again later.", {
      cause: error
    });
  }
}
async function createPatient(createdById, data) {
  try {
    const rows = await db.insert(patients).values({
      createdById,
      name: data.name,
      age: data.age,
      gender: data.gender,
      email: data.email,
      phone: data.phone,
      address: data.address,
      bloodGroup: data.bloodGroup,
      medicalHistory: data.medicalHistory
    }).returning();
    return rows[0];
  } catch (error) {
    console.error("Database createPatient failed:");
    throw new Error("Failed to create patient record.", { cause: error });
  }
}
async function getPatientsByUser(userId) {
  try {
    return await db.select().from(patients).where(eq(patients.createdById, userId)).orderBy(desc(patients.createdAt));
  } catch (error) {
    console.error("Database getPatientsByUser failed:");
    throw new Error("Failed to retrieve patient records.", { cause: error });
  }
}
async function getPatientById(id) {
  try {
    const rows = await db.select().from(patients).where(eq(patients.id, id)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error("Database getPatientById failed:");
    throw new Error("Failed to retrieve patient record.", { cause: error });
  }
}
async function updatePatient(id, data) {
  try {
    const rows = await db.update(patients).set({
      name: data.name,
      age: data.age,
      gender: data.gender,
      email: data.email,
      phone: data.phone,
      address: data.address,
      bloodGroup: data.bloodGroup,
      medicalHistory: data.medicalHistory,
      updatedAt: /* @__PURE__ */ new Date()
    }).where(eq(patients.id, id)).returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error("Database updatePatient failed:");
    throw new Error("Failed to update patient record.", { cause: error });
  }
}
async function deletePatient(id) {
  try {
    const rows = await db.delete(patients).where(eq(patients.id, id)).returning({ id: patients.id });
    return rows[0] ?? null;
  } catch (error) {
    console.error("Database deletePatient failed:");
    throw new Error("Failed to delete patient record.", { cause: error });
  }
}
async function createDoctor(createdById, data) {
  try {
    const rows = await db.insert(doctors).values({
      createdById,
      name: data.name,
      email: data.email,
      phone: data.phone,
      specialization: data.specialization,
      licenseNumber: data.licenseNumber,
      experienceYears: data.experienceYears,
      hospitalName: data.hospitalName
    }).returning();
    return rows[0];
  } catch (error) {
    if (getPgCode(error) === "23505") {
      throw new ConflictError(
        "A doctor with this email or medical license number already exists."
      );
    }
    console.error("Database createDoctor failed:");
    throw new Error("Failed to create doctor record.", { cause: error });
  }
}
async function getAllDoctors() {
  try {
    return await db.select().from(doctors).orderBy(doctors.name);
  } catch (error) {
    console.error("Database getAllDoctors failed:");
    throw new Error("Failed to retrieve doctors.", { cause: error });
  }
}
async function getDoctorById(id) {
  try {
    const rows = await db.select().from(doctors).where(eq(doctors.id, id)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error("Database getDoctorById failed:");
    throw new Error("Failed to retrieve doctor record.", { cause: error });
  }
}
async function updateDoctor(id, data) {
  try {
    const rows = await db.update(doctors).set({
      name: data.name,
      email: data.email,
      phone: data.phone,
      specialization: data.specialization,
      licenseNumber: data.licenseNumber,
      experienceYears: data.experienceYears,
      hospitalName: data.hospitalName,
      updatedAt: /* @__PURE__ */ new Date()
    }).where(eq(doctors.id, id)).returning();
    return rows[0] ?? null;
  } catch (error) {
    if (getPgCode(error) === "23505") {
      throw new ConflictError(
        "Another doctor already uses this email or medical license number."
      );
    }
    console.error("Database updateDoctor failed:");
    throw new Error("Failed to update doctor record.", { cause: error });
  }
}
async function deleteDoctor(id) {
  try {
    const rows = await db.delete(doctors).where(eq(doctors.id, id)).returning({ id: doctors.id });
    return rows[0] ?? null;
  } catch (error) {
    console.error("Database deleteDoctor failed:");
    throw new Error("Failed to delete doctor record.", { cause: error });
  }
}
async function createMapping(input) {
  try {
    const rows = await db.insert(patientDoctorMappings).values({
      patientId: input.patientId,
      doctorId: input.doctorId,
      assignedById: input.assignedById,
      notes: input.notes
    }).returning();
    return rows[0];
  } catch (error) {
    if (getPgCode(error) === "23505") {
      throw new ConflictError(
        "This doctor is already assigned to the selected patient."
      );
    }
    console.error("Database createMapping failed:");
    throw new Error("Failed to assign doctor to patient.", { cause: error });
  }
}
async function getAllMappingsForUser(userId) {
  try {
    return await db.select({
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
      doctorLicenseNumber: doctors.licenseNumber
    }).from(patientDoctorMappings).innerJoin(patients, eq(patientDoctorMappings.patientId, patients.id)).innerJoin(doctors, eq(patientDoctorMappings.doctorId, doctors.id)).where(eq(patients.createdById, userId)).orderBy(desc(patientDoctorMappings.assignedAt));
  } catch (error) {
    console.error("Database getAllMappingsForUser failed:");
    throw new Error("Failed to retrieve patient-doctor mappings.", {
      cause: error
    });
  }
}
async function getMappingsByPatientId(patientId) {
  try {
    return await db.select({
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
      doctorHospitalName: doctors.hospitalName
    }).from(patientDoctorMappings).innerJoin(doctors, eq(patientDoctorMappings.doctorId, doctors.id)).where(eq(patientDoctorMappings.patientId, patientId)).orderBy(desc(patientDoctorMappings.assignedAt));
  } catch (error) {
    console.error("Database getMappingsByPatientId failed:");
    throw new Error("Failed to retrieve assigned doctors for patient.", {
      cause: error
    });
  }
}
async function getMappingByIdWithOwner(mappingId) {
  try {
    const rows = await db.select({
      id: patientDoctorMappings.id,
      patientId: patientDoctorMappings.patientId,
      doctorId: patientDoctorMappings.doctorId,
      patientCreatedById: patients.createdById
    }).from(patientDoctorMappings).innerJoin(patients, eq(patientDoctorMappings.patientId, patients.id)).where(eq(patientDoctorMappings.id, mappingId)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error("Database getMappingByIdWithOwner failed:");
    throw new Error("Failed to look up mapping record.", { cause: error });
  }
}
async function deleteMapping(mappingId) {
  try {
    const rows = await db.delete(patientDoctorMappings).where(eq(patientDoctorMappings.id, mappingId)).returning({ id: patientDoctorMappings.id });
    return rows[0] ?? null;
  } catch (error) {
    console.error("Database deleteMapping failed:");
    throw new Error("Failed to remove doctor assignment.", { cause: error });
  }
}

// src/lib/jwt.ts
import crypto2 from "node:crypto";
import jwt from "jsonwebtoken";
var ephemeralFallbackSecret = crypto2.randomBytes(32).toString("hex");
function getJwtSecret() {
  const envSecret = process.env["JWT_SECRET"];
  return envSecret && envSecret.trim().length > 0 ? envSecret.trim() : ephemeralFallbackSecret;
}
function hashPassword(password) {
  const salt = crypto2.randomBytes(16).toString("hex");
  const derived = crypto2.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}
function verifyPassword(password, storedHash) {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const originalBuf = Buffer.from(originalHex, "hex");
  const derivedBuf = crypto2.scryptSync(password, salt, 64);
  if (originalBuf.length !== derivedBuf.length) {
    return false;
  }
  return crypto2.timingSafeEqual(originalBuf, derivedBuf);
}
function signAccessToken(user) {
  const payload = {
    userId: user.id,
    uid: user.uid,
    email: user.email,
    name: user.name,
    tokenType: "access"
  };
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "1h" });
}
function signRefreshToken(user) {
  const payload = {
    userId: user.id,
    uid: user.uid,
    email: user.email,
    name: user.name,
    tokenType: "refresh"
  };
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d" });
}
function verifyJwtToken(token) {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (typeof decoded === "object" && decoded !== null && typeof decoded.userId === "number" && typeof decoded.uid === "string" && typeof decoded.email === "string" && typeof decoded.name === "string" && (decoded.tokenType === "access" || decoded.tokenType === "refresh")) {
      return decoded;
    }
    return null;
  } catch {
    return null;
  }
}

// src/lib/validation.ts
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var VALID_GENDERS = /* @__PURE__ */ new Set(["Male", "Female", "Other"]);
function parsePositiveIntId(raw) {
  if (typeof raw === "number") {
    return Number.isInteger(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw === "string" && /^\d+$/.test(raw.trim())) {
    const num = Number.parseInt(raw.trim(), 10);
    return Number.isSafeInteger(num) && num > 0 ? num : null;
  }
  return null;
}
function validateRegisterInput(body) {
  const obj = body && typeof body === "object" ? body : {};
  const errors = {};
  const name = typeof obj.name === "string" ? obj.name.trim() : "";
  const email = typeof obj.email === "string" ? obj.email.trim().toLowerCase() : "";
  const password = typeof obj.password === "string" ? obj.password : "";
  if (name.length < 2 || name.length > 150) {
    errors.name = "Name must be between 2 and 150 characters.";
  }
  if (!EMAIL_RE.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: "Validation failed.", errors };
  }
  return { ok: true, data: { name, email, password } };
}
function validateLoginInput(body) {
  const obj = body && typeof body === "object" ? body : {};
  const errors = {};
  const email = typeof obj.email === "string" ? obj.email.trim().toLowerCase() : "";
  const password = typeof obj.password === "string" ? obj.password : "";
  if (!EMAIL_RE.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!password) {
    errors.password = "Password is required.";
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: "Validation failed.", errors };
  }
  return { ok: true, data: { email, password } };
}
function validateProfileUpdateInput(body) {
  const obj = body && typeof body === "object" ? body : {};
  const name = typeof obj.name === "string" ? obj.name.trim() : "";
  if (name.length < 2 || name.length > 150) {
    return {
      ok: false,
      message: "Validation failed.",
      errors: { name: "Name must be between 2 and 150 characters." }
    };
  }
  return { ok: true, data: { name } };
}
function validatePatientInput(body) {
  const obj = body && typeof body === "object" ? body : {};
  const errors = {};
  const name = typeof obj.name === "string" ? obj.name.trim() : "";
  const rawAge = obj.age;
  const age = typeof rawAge === "number" ? rawAge : typeof rawAge === "string" && rawAge.trim() !== "" ? Number(rawAge) : Number.NaN;
  const genderRaw = typeof obj.gender === "string" ? obj.gender.trim() : "";
  const gender = genderRaw.toLowerCase() === "male" ? "Male" : genderRaw.toLowerCase() === "female" ? "Female" : genderRaw.toLowerCase() === "other" ? "Other" : genderRaw;
  if (obj.email !== void 0 && obj.email !== null && typeof obj.email !== "string") {
    errors.email = "Email must be a string.";
  }
  const emailRaw = typeof obj.email === "string" ? obj.email.trim().toLowerCase() : "";
  const phone = typeof obj.phone === "string" ? obj.phone.trim() : "";
  const address = typeof obj.address === "string" ? obj.address.trim() : "";
  const rawBloodInput = obj.bloodGroup !== void 0 ? obj.bloodGroup : obj.blood_group;
  if (rawBloodInput !== void 0 && rawBloodInput !== null && typeof rawBloodInput !== "string") {
    errors.blood_group = "Blood group must be a string.";
  }
  const bloodRaw = typeof rawBloodInput === "string" ? rawBloodInput.trim() : "";
  const rawHistoryInput = obj.medicalHistory !== void 0 ? obj.medicalHistory : obj.medical_history;
  if (rawHistoryInput !== void 0 && rawHistoryInput !== null && typeof rawHistoryInput !== "string") {
    errors.medical_history = "Medical history must be a string.";
  }
  const historyRaw = typeof rawHistoryInput === "string" ? rawHistoryInput.trim() : "";
  if (name.length < 2 || name.length > 150) {
    errors.name = "Patient name must be between 2 and 150 characters.";
  }
  if (!Number.isInteger(age) || age < 0 || age > 150) {
    errors.age = "Age must be a whole number between 0 and 150.";
  }
  if (!VALID_GENDERS.has(gender)) {
    errors.gender = "Gender must be Male, Female, or Other.";
  }
  if (emailRaw && !EMAIL_RE.test(emailRaw)) {
    errors.email = "Enter a valid email address.";
  }
  if (phone.length < 5 || phone.length > 32) {
    errors.phone = "Phone number must be between 5 and 32 characters.";
  }
  if (address.length < 3 || address.length > 500) {
    errors.address = "Address must be at least 3 characters.";
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: "Patient validation failed.", errors };
  }
  return {
    ok: true,
    data: {
      name,
      age,
      gender,
      email: emailRaw || null,
      phone,
      address,
      bloodGroup: bloodRaw || null,
      medicalHistory: historyRaw || null
    }
  };
}
function validateDoctorInput(body) {
  const obj = body && typeof body === "object" ? body : {};
  const errors = {};
  const name = typeof obj.name === "string" ? obj.name.trim() : "";
  const email = typeof obj.email === "string" ? obj.email.trim().toLowerCase() : "";
  const phone = typeof obj.phone === "string" ? obj.phone.trim() : "";
  const specialization = typeof obj.specialization === "string" ? obj.specialization.trim() : "";
  const licenseRaw = typeof obj.licenseNumber === "string" ? obj.licenseNumber.trim().toUpperCase() : typeof obj.license_number === "string" ? obj.license_number.trim().toUpperCase() : "";
  const rawExp = obj.experienceYears ?? obj.experience_years ?? 0;
  const experienceYears = typeof rawExp === "number" ? rawExp : typeof rawExp === "string" && rawExp.trim() !== "" ? Number(rawExp) : 0;
  const rawHospitalInput = obj.hospitalName !== void 0 ? obj.hospitalName : obj.hospital_name;
  if (rawHospitalInput !== void 0 && rawHospitalInput !== null && typeof rawHospitalInput !== "string") {
    errors.hospital_name = "Hospital name must be a string.";
  }
  const hospitalRaw = typeof rawHospitalInput === "string" ? rawHospitalInput.trim() : "";
  if (name.length < 2 || name.length > 150) {
    errors.name = "Doctor name must be between 2 and 150 characters.";
  }
  if (!EMAIL_RE.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (phone.length < 5 || phone.length > 32) {
    errors.phone = "Phone number must be between 5 and 32 characters.";
  }
  if (specialization.length < 2 || specialization.length > 120) {
    errors.specialization = "Specialization is required.";
  }
  if (licenseRaw.length < 2 || licenseRaw.length > 64) {
    errors.license_number = "Medical license number is required.";
  }
  if (!Number.isInteger(experienceYears) || experienceYears < 0 || experienceYears > 80) {
    errors.experience_years = "Experience years must be between 0 and 80.";
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: "Doctor validation failed.", errors };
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
      hospitalName: hospitalRaw || null
    }
  };
}
function validateMappingInput(body) {
  const obj = body && typeof body === "object" ? body : {};
  const errors = {};
  const patientId = parsePositiveIntId(obj.patientId ?? obj.patient_id ?? obj.patient);
  const doctorId = parsePositiveIntId(obj.doctorId ?? obj.doctor_id ?? obj.doctor);
  const notes = typeof obj.notes === "string" ? obj.notes.trim() : "";
  if (!patientId) {
    errors.patient_id = "A valid positive patient ID is required.";
  }
  if (!doctorId) {
    errors.doctor_id = "A valid positive doctor ID is required.";
  }
  if (Object.keys(errors).length > 0 || !patientId || !doctorId) {
    return { ok: false, message: "Mapping validation failed.", errors };
  }
  return {
    ok: true,
    data: {
      patientId,
      doctorId,
      notes: notes || null
    }
  };
}

// src/lib/firebase-admin.ts
import { createRemoteJWKSet, jwtVerify } from "jose";

// firebase-applet-config.json
var firebase_applet_config_default = {
  projectId: "isometric-circlet-t07pf",
  appId: "1:357834713734:web:2efe5a3c64ff350947ff07",
  apiKey: "AIzaSyDi8-aA90zHsnGRuCMJhL7dApcXBzijBzo",
  authDomain: "isometric-circlet-t07pf.firebaseapp.com",
  storageBucket: "isometric-circlet-t07pf.firebasestorage.app",
  messagingSenderId: "357834713734",
  measurementId: "",
  oAuthClientId: "357834713734-ha6j4okac2os16ofui0q938261ag6bb9.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};

// src/lib/firebase-admin.ts
var projectId = process.env["FIREBASE_PROJECT_ID"] || process.env["VITE_FIREBASE_PROJECT_ID"] || firebase_applet_config_default.projectId;
var keys = createRemoteJWKSet(new URL(
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
));
var adminAuth = {
  async verifyIdToken(token) {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ["RS256"],
      issuer: "https://securetoken.google.com/" + projectId,
      audience: projectId,
      requiredClaims: ["exp", "iat", "sub", "auth_time"],
      clockTolerance: 60
    });
    const maxAllowedIssuedAt = Math.floor(Date.now() / 1e3) + 60;
    if (!payload.sub || payload.sub.length > 128 || !payload.iat || payload.iat > maxAllowedIssuedAt || typeof payload.auth_time !== "number" || payload.auth_time > maxAllowedIssuedAt || typeof payload.email !== "string" || payload.email_verified !== true) {
      throw new Error("Invalid Firebase identity");
    }
    return { uid: payload.sub, email: payload.email, name: payload.name };
  }
};

// src/middleware/auth.ts
var requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication credentials were not provided." });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "Authentication token is empty." });
    return;
  }
  const jwtPayload = verifyJwtToken(token);
  if (jwtPayload && jwtPayload.tokenType === "access") {
    try {
      const dbUser = await findUserById(jwtPayload.userId);
      if (!dbUser) {
        res.status(401).json({ error: "User account no longer exists." });
        return;
      }
      req.authUser = {
        id: dbUser.id,
        uid: dbUser.uid,
        name: dbUser.name,
        email: dbUser.email,
        authProvider: dbUser.authProvider,
        createdAt: dbUser.createdAt
      };
      next();
      return;
    } catch (error) {
      console.error("Error verifying JWT user in database:", error);
      res.status(500).json({ error: "Failed to authenticate request." });
      return;
    }
  }
  try {
    const decodedFirebase = await adminAuth.verifyIdToken(token);
    const email = decodedFirebase.email ?? "";
    const displayName = typeof decodedFirebase.name === "string" && decodedFirebase.name.trim() ? decodedFirebase.name.trim() : email.split("@")[0] || "Clinician";
    const syncedUser = await getOrCreateFirebaseUser(
      decodedFirebase.uid,
      email,
      displayName
    );
    req.authUser = {
      id: syncedUser.id,
      uid: syncedUser.uid,
      name: syncedUser.name,
      email: syncedUser.email,
      authProvider: syncedUser.authProvider,
      createdAt: syncedUser.createdAt
    };
    next();
    return;
  } catch {
    res.status(401).json({ error: "Invalid or expired authentication token." });
    return;
  }
};

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var app = express();
var PORT = Number(process.env["PORT"] ?? 3e3);
var configuredOrigins = (process.env["CORS_ALLOWED_ORIGINS"] ?? "").split(",").map((o) => o.trim()).filter(Boolean);
app.use("/api", (req, res, next) => {
  const origin = req.headers.origin;
  if (configuredOrigins.length > 0) {
    if (origin && configuredOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
    }
  } else if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  next();
});
app.use(express.json({ limit: "1mb" }));
function sendServerError(res, fallbackMessage, error) {
  if (error instanceof ConflictError) {
    res.status(409).json({ error: error.message });
    return;
  }
  const cause = error?.cause?.cause;
  const code = cause?.code || "UNKNOWN";
  res.status(500).json({ error: fallbackMessage, code: /^[A-Z0-9_]{3,48}$/.test(code) ? code : "UNKNOWN" });
}
app.post("/api/auth/register/", async (req, res) => {
  const parsed = validateRegisterInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message, details: parsed.errors });
    return;
  }
  try {
    const passwordHash = hashPassword(parsed.data.password);
    const user = await createJwtUser({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash
    });
    const access = signAccessToken(user);
    const refresh = signRefreshToken(user);
    res.status(201).json({
      user: {
        id: user.id,
        uid: user.uid,
        name: user.name,
        email: user.email,
        authProvider: user.authProvider,
        created_at: user.createdAt
      },
      access,
      refresh
    });
  } catch (error) {
    sendServerError(res, "Registration failed.", error);
  }
});
app.post("/api/auth/login/", async (req, res) => {
  const parsed = validateLoginInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message, details: parsed.errors });
    return;
  }
  try {
    const user = await findJwtUserByEmail(parsed.data.email);
    if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }
    const access = signAccessToken(user);
    const refresh = signRefreshToken(user);
    res.status(200).json({
      user: {
        id: user.id,
        uid: user.uid,
        name: user.name,
        email: user.email,
        authProvider: user.authProvider,
        created_at: user.createdAt
      },
      access,
      refresh
    });
  } catch (error) {
    sendServerError(res, "Login failed.", error);
  }
});
app.get("/api/auth/me/", requireAuth, async (req, res) => {
  const u = req.authUser;
  res.status(200).json({
    user: {
      id: u.id,
      uid: u.uid,
      name: u.name,
      email: u.email,
      authProvider: u.authProvider,
      created_at: u.createdAt
    }
  });
});
app.put("/api/auth/me/", requireAuth, async (req, res) => {
  const parsed = validateProfileUpdateInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message, details: parsed.errors });
    return;
  }
  try {
    const updated = await updateUserName(req.authUser.id, parsed.data.name);
    if (!updated) {
      res.status(404).json({ error: "User account not found." });
      return;
    }
    res.status(200).json({
      user: {
        id: updated.id,
        uid: updated.uid,
        name: updated.name,
        email: updated.email,
        authProvider: updated.authProvider,
        created_at: updated.createdAt
      }
    });
  } catch (error) {
    sendServerError(res, "Failed to update profile.", error);
  }
});
app.post("/api/patients/", requireAuth, async (req, res) => {
  const parsed = validatePatientInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message, details: parsed.errors });
    return;
  }
  try {
    const patient = await createPatient(req.authUser.id, parsed.data);
    res.status(201).json(patient);
  } catch (error) {
    sendServerError(res, "Failed to create patient.", error);
  }
});
app.get("/api/patients/", requireAuth, async (req, res) => {
  try {
    const rows = await getPatientsByUser(req.authUser.id);
    res.status(200).json(rows);
  } catch (error) {
    sendServerError(res, "Failed to fetch patients.", error);
  }
});
app.get("/api/patients/:id/", requireAuth, async (req, res) => {
  const patientId = parsePositiveIntId(req.params["id"]);
  if (!patientId) {
    res.status(400).json({ error: "Invalid patient ID." });
    return;
  }
  try {
    const patient = await getPatientById(patientId);
    if (!patient) {
      res.status(404).json({ error: "Patient not found." });
      return;
    }
    if (patient.createdById !== req.authUser.id) {
      res.status(403).json({ error: "You do not have permission to view this patient." });
      return;
    }
    res.status(200).json(patient);
  } catch (error) {
    sendServerError(res, "Failed to fetch patient details.", error);
  }
});
app.put("/api/patients/:id/", requireAuth, async (req, res) => {
  const patientId = parsePositiveIntId(req.params["id"]);
  if (!patientId) {
    res.status(400).json({ error: "Invalid patient ID." });
    return;
  }
  const parsed = validatePatientInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message, details: parsed.errors });
    return;
  }
  try {
    const existing = await getPatientById(patientId);
    if (!existing) {
      res.status(404).json({ error: "Patient not found." });
      return;
    }
    if (existing.createdById !== req.authUser.id) {
      res.status(403).json({ error: "You do not have permission to update this patient." });
      return;
    }
    const updated = await updatePatient(patientId, parsed.data);
    res.status(200).json(updated);
  } catch (error) {
    sendServerError(res, "Failed to update patient.", error);
  }
});
app.delete("/api/patients/:id/", requireAuth, async (req, res) => {
  const patientId = parsePositiveIntId(req.params["id"]);
  if (!patientId) {
    res.status(400).json({ error: "Invalid patient ID." });
    return;
  }
  try {
    const existing = await getPatientById(patientId);
    if (!existing) {
      res.status(404).json({ error: "Patient not found." });
      return;
    }
    if (existing.createdById !== req.authUser.id) {
      res.status(403).json({ error: "You do not have permission to delete this patient." });
      return;
    }
    await deletePatient(patientId);
    res.status(204).send();
  } catch (error) {
    sendServerError(res, "Failed to delete patient.", error);
  }
});
app.post("/api/doctors/", requireAuth, async (req, res) => {
  const parsed = validateDoctorInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message, details: parsed.errors });
    return;
  }
  try {
    const doctor = await createDoctor(req.authUser.id, parsed.data);
    res.status(201).json(doctor);
  } catch (error) {
    sendServerError(res, "Failed to create doctor.", error);
  }
});
app.get("/api/doctors/", requireAuth, async (_req, res) => {
  try {
    const rows = await getAllDoctors();
    res.status(200).json(rows);
  } catch (error) {
    sendServerError(res, "Failed to fetch doctors.", error);
  }
});
app.get("/api/doctors/:id/", requireAuth, async (req, res) => {
  const doctorId = parsePositiveIntId(req.params["id"]);
  if (!doctorId) {
    res.status(400).json({ error: "Invalid doctor ID." });
    return;
  }
  try {
    const doctor = await getDoctorById(doctorId);
    if (!doctor) {
      res.status(404).json({ error: "Doctor not found." });
      return;
    }
    res.status(200).json(doctor);
  } catch (error) {
    sendServerError(res, "Failed to fetch doctor details.", error);
  }
});
app.put("/api/doctors/:id/", requireAuth, async (req, res) => {
  const doctorId = parsePositiveIntId(req.params["id"]);
  if (!doctorId) {
    res.status(400).json({ error: "Invalid doctor ID." });
    return;
  }
  const parsed = validateDoctorInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message, details: parsed.errors });
    return;
  }
  try {
    const existing = await getDoctorById(doctorId);
    if (!existing) {
      res.status(404).json({ error: "Doctor not found." });
      return;
    }
    if (existing.createdById !== req.authUser.id) {
      res.status(403).json({ error: "Only the creator can modify this doctor." });
      return;
    }
    const updated = await updateDoctor(doctorId, parsed.data);
    res.status(200).json(updated);
  } catch (error) {
    sendServerError(res, "Failed to update doctor.", error);
  }
});
app.delete("/api/doctors/:id/", requireAuth, async (req, res) => {
  const doctorId = parsePositiveIntId(req.params["id"]);
  if (!doctorId) {
    res.status(400).json({ error: "Invalid doctor ID." });
    return;
  }
  try {
    const existing = await getDoctorById(doctorId);
    if (!existing) {
      res.status(404).json({ error: "Doctor not found." });
      return;
    }
    if (existing.createdById !== req.authUser.id) {
      res.status(403).json({ error: "Only the creator can modify this doctor." });
      return;
    }
    await deleteDoctor(doctorId);
    res.status(204).send();
  } catch (error) {
    sendServerError(res, "Failed to delete doctor.", error);
  }
});
app.post("/api/mappings/", requireAuth, async (req, res) => {
  const parsed = validateMappingInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message, details: parsed.errors });
    return;
  }
  try {
    const patient = await getPatientById(parsed.data.patientId);
    if (!patient) {
      res.status(404).json({ error: "Patient not found." });
      return;
    }
    if (patient.createdById !== req.authUser.id) {
      res.status(403).json({ error: "You can only assign doctors to your own patients." });
      return;
    }
    const doctor = await getDoctorById(parsed.data.doctorId);
    if (!doctor) {
      res.status(404).json({ error: "Doctor not found." });
      return;
    }
    const mapping = await createMapping({
      patientId: parsed.data.patientId,
      doctorId: parsed.data.doctorId,
      assignedById: req.authUser.id,
      notes: parsed.data.notes
    });
    res.status(201).json(mapping);
  } catch (error) {
    sendServerError(res, "Failed to create patient-doctor mapping.", error);
  }
});
app.get("/api/mappings/", requireAuth, async (req, res) => {
  try {
    const rows = await getAllMappingsForUser(req.authUser.id);
    res.status(200).json(rows);
  } catch (error) {
    sendServerError(res, "Failed to retrieve mappings.", error);
  }
});
app.get("/api/mappings/:patientId/", requireAuth, async (req, res) => {
  const patientId = parsePositiveIntId(req.params["patientId"]);
  if (!patientId) {
    res.status(400).json({ error: "Invalid patient ID." });
    return;
  }
  try {
    const patient = await getPatientById(patientId);
    if (!patient) {
      res.status(404).json({ error: "Patient not found." });
      return;
    }
    if (patient.createdById !== req.authUser.id) {
      res.status(403).json({ error: "You do not have permission to view mappings for this patient." });
      return;
    }
    const assignedDoctors = await getMappingsByPatientId(patientId);
    res.status(200).json({
      patient_id: patient.id,
      patient_name: patient.name,
      assigned_doctors: assignedDoctors
    });
  } catch (error) {
    sendServerError(res, "Failed to retrieve assigned doctors.", error);
  }
});
app.delete("/api/mappings/:id/", requireAuth, async (req, res) => {
  const mappingId = parsePositiveIntId(req.params["id"]);
  if (!mappingId) {
    res.status(400).json({ error: "Invalid mapping ID." });
    return;
  }
  try {
    const mapping = await getMappingByIdWithOwner(mappingId);
    if (!mapping) {
      res.status(404).json({ error: "Patient-doctor mapping not found." });
      return;
    }
    if (mapping.patientCreatedById !== req.authUser.id) {
      res.status(403).json({ error: "You do not have permission to remove this mapping." });
      return;
    }
    await deleteMapping(mappingId);
    res.status(204).send();
  } catch (error) {
    sendServerError(res, "Failed to remove mapping.", error);
  }
});
var DJANGO_DIR = path.resolve(process.env.VERCEL ? process.cwd() : __dirname, "django_backend");
function collectDjangoFiles(dir, acc) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === "__pycache__" || entry.name.startsWith(".")) continue;
    const full = path.resolve(dir, entry.name);
    if (!full.startsWith(DJANGO_DIR + path.sep)) continue;
    if (entry.isDirectory()) {
      collectDjangoFiles(full, acc);
    } else if (entry.isFile()) {
      const rel = path.relative(DJANGO_DIR, full).replace(/\\/g, "/");
      acc.push({
        path: rel,
        content: fs.readFileSync(full, "utf8")
      });
    }
  }
}
app.get("/api/django-files/", (_req, res) => {
  try {
    const files = [];
    collectDjangoFiles(DJANGO_DIR, files);
    files.sort((a, b) => a.path.localeCompare(b.path));
    res.status(200).json({ files });
  } catch (error) {
    sendServerError(res, "Failed to load Django project files.", error);
  }
});
app.get("/api/health/", (_req, res) => {
  res.status(200).json({
    ok: true,
    runtime: process.env["VERCEL"] ? "vercel" : "node",
    hasDatabaseUrl: Boolean(process.env["DATABASE_URL"]),
    hasSqlHost: Boolean(process.env["SQL_HOST"])
  });
});
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});
app.use(
  (err, _req, res, _next) => {
    console.error("Express middleware error:", err);
    if (res.headersSent) return;
    if (err instanceof SyntaxError && "body" in err) {
      res.status(400).json({ error: "Invalid JSON request body." });
      return;
    }
    res.status(500).json({ error: "Internal server error." });
  }
);
async function startServer() {
  if (process.env["NODE_ENV"] !== "production") {
    const vitePkg = "vite";
    const { createServer: createViteServer } = await import(
      /* @vite-ignore */
      vitePkg
    );
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distFolder = "dist";
    const distDir = path.resolve(__dirname, distFolder);
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CarePulse Healthcare Backend running on http://0.0.0.0:${PORT}`);
  });
}
function handler(req, res) {
  try {
    return app(req, res);
  } catch (err) {
    console.error("Unhandled serverless invocation error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Serverless function execution failed." });
    }
  }
}
if (!process.env.VERCEL) void startServer();
export {
  handler as default
};
