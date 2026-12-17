import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ConflictError,
  createDoctor,
  createJwtUser,
  createMapping,
  createPatient,
  deleteDoctor,
  deleteMapping,
  deletePatient,
  findJwtUserByEmail,
  getAllDoctors,
  getAllMappingsForUser,
  getDoctorById,
  getMappingByIdWithOwner,
  getMappingsByPatientId,
  getPatientById,
  getPatientsByUser,
  updateDoctor,
  updatePatient,
  updateUserName,
} from './src/db/queries.ts';
import {
  hashPassword,
  signAccessToken,
  signRefreshToken,
  verifyPassword,
} from './src/lib/jwt.ts';
import {
  parsePositiveIntId,
  validateDoctorInput,
  validateLoginInput,
  validateMappingInput,
  validatePatientInput,
  validateProfileUpdateInput,
  validateRegisterInput,
} from './src/lib/validation.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env['PORT'] ?? 3000);

const configuredOrigins = (process.env['CORS_ALLOWED_ORIGINS'] ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use('/api', (req, res, next) => {
  const origin = req.headers.origin;
  if (configuredOrigins.length > 0) {
    if (origin && configuredOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
  } else if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.use(express.json({ limit: '1mb' }));

function sendServerError(res: Response, fallbackMessage: string, error: unknown) {
  if (error instanceof ConflictError) {
    res.status(409).json({ error: error.message });
    return;
  }
  const cause = (error as {cause?: {cause?: {code?:string}}})?.cause?.cause;
  const code = cause?.code || 'UNKNOWN';
  res.status(500).json({ error: fallbackMessage, code: /^[A-Z0-9_]{3,48}$/.test(code) ? code : 'UNKNOWN' });
}

// ---------------------------------------------------------------------------
// 1. Authentication APIs
// ---------------------------------------------------------------------------

app.post('/api/auth/register/', async (req: Request, res: Response) => {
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
      passwordHash,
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
        created_at: user.createdAt,
      },
      access,
      refresh,
    });
  } catch (error) {
    sendServerError(res, 'Registration failed.', error);
  }
});

app.post('/api/auth/login/', async (req: Request, res: Response) => {
  const parsed = validateLoginInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message, details: parsed.errors });
    return;
  }

  try {
    const user = await findJwtUserByEmail(parsed.data.email);
    if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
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
        created_at: user.createdAt,
      },
      access,
      refresh,
    });
  } catch (error) {
    sendServerError(res, 'Login failed.', error);
  }
});

app.get('/api/auth/me/', requireAuth, async (req: AuthRequest, res: Response) => {
  const u = req.authUser!;
  res.status(200).json({
    user: {
      id: u.id,
      uid: u.uid,
      name: u.name,
      email: u.email,
      authProvider: u.authProvider,
      created_at: u.createdAt,
    },
  });
});

app.put('/api/auth/me/', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = validateProfileUpdateInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message, details: parsed.errors });
    return;
  }
  try {
    const updated = await updateUserName(req.authUser!.id, parsed.data.name);
    if (!updated) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }
    res.status(200).json({
      user: {
        id: updated.id,
        uid: updated.uid,
        name: updated.name,
        email: updated.email,
        authProvider: updated.authProvider,
        created_at: updated.createdAt,
      },
    });
  } catch (error) {
    sendServerError(res, 'Failed to update profile.', error);
  }
});

// ---------------------------------------------------------------------------
// 2. Patient Management APIs
// ---------------------------------------------------------------------------

app.post('/api/patients/', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = validatePatientInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message, details: parsed.errors });
    return;
  }

  try {
    const patient = await createPatient(req.authUser!.id, parsed.data);
    res.status(201).json(patient);
  } catch (error) {
    sendServerError(res, 'Failed to create patient.', error);
  }
});

app.get('/api/patients/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await getPatientsByUser(req.authUser!.id);
    res.status(200).json(rows);
  } catch (error) {
    sendServerError(res, 'Failed to fetch patients.', error);
  }
});

app.get('/api/patients/:id/', requireAuth, async (req: AuthRequest, res: Response) => {
  const patientId = parsePositiveIntId(req.params['id']);
  if (!patientId) {
    res.status(400).json({ error: 'Invalid patient ID.' });
    return;
  }

  try {
    const patient = await getPatientById(patientId);
    if (!patient) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }
    if (patient.createdById !== req.authUser!.id) {
      res.status(403).json({ error: 'You do not have permission to view this patient.' });
      return;
    }
    res.status(200).json(patient);
  } catch (error) {
    sendServerError(res, 'Failed to fetch patient details.', error);
  }
});

app.put('/api/patients/:id/', requireAuth, async (req: AuthRequest, res: Response) => {
  const patientId = parsePositiveIntId(req.params['id']);
  if (!patientId) {
    res.status(400).json({ error: 'Invalid patient ID.' });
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
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }
    if (existing.createdById !== req.authUser!.id) {
      res.status(403).json({ error: 'You do not have permission to update this patient.' });
      return;
    }
    const updated = await updatePatient(patientId, parsed.data);
    res.status(200).json(updated);
  } catch (error) {
    sendServerError(res, 'Failed to update patient.', error);
  }
});

app.delete('/api/patients/:id/', requireAuth, async (req: AuthRequest, res: Response) => {
  const patientId = parsePositiveIntId(req.params['id']);
  if (!patientId) {
    res.status(400).json({ error: 'Invalid patient ID.' });
    return;
  }

  try {
    const existing = await getPatientById(patientId);
    if (!existing) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }
    if (existing.createdById !== req.authUser!.id) {
      res.status(403).json({ error: 'You do not have permission to delete this patient.' });
      return;
    }
    await deletePatient(patientId);
    res.status(204).send();
  } catch (error) {
    sendServerError(res, 'Failed to delete patient.', error);
  }
});

// ---------------------------------------------------------------------------
// 3. Doctor Management APIs
// ---------------------------------------------------------------------------

app.post('/api/doctors/', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = validateDoctorInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message, details: parsed.errors });
    return;
  }

  try {
    const doctor = await createDoctor(req.authUser!.id, parsed.data);
    res.status(201).json(doctor);
  } catch (error) {
    sendServerError(res, 'Failed to create doctor.', error);
  }
});

app.get('/api/doctors/', requireAuth, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await getAllDoctors();
    res.status(200).json(rows);
  } catch (error) {
    sendServerError(res, 'Failed to fetch doctors.', error);
  }
});

app.get('/api/doctors/:id/', requireAuth, async (req: AuthRequest, res: Response) => {
  const doctorId = parsePositiveIntId(req.params['id']);
  if (!doctorId) {
    res.status(400).json({ error: 'Invalid doctor ID.' });
    return;
  }

  try {
    const doctor = await getDoctorById(doctorId);
    if (!doctor) {
      res.status(404).json({ error: 'Doctor not found.' });
      return;
    }
    res.status(200).json(doctor);
  } catch (error) {
    sendServerError(res, 'Failed to fetch doctor details.', error);
  }
});

app.put('/api/doctors/:id/', requireAuth, async (req: AuthRequest, res: Response) => {
  const doctorId = parsePositiveIntId(req.params['id']);
  if (!doctorId) {
    res.status(400).json({ error: 'Invalid doctor ID.' });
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
      res.status(404).json({ error: 'Doctor not found.' });
      return;
    }
    if (existing.createdById !== req.authUser!.id) {
      res.status(403).json({ error: 'Only the creator can modify this doctor.' });
      return;
    }
    const updated = await updateDoctor(doctorId, parsed.data);
    res.status(200).json(updated);
  } catch (error) {
    sendServerError(res, 'Failed to update doctor.', error);
  }
});

app.delete('/api/doctors/:id/', requireAuth, async (req: AuthRequest, res: Response) => {
  const doctorId = parsePositiveIntId(req.params['id']);
  if (!doctorId) {
    res.status(400).json({ error: 'Invalid doctor ID.' });
    return;
  }

  try {
    const existing = await getDoctorById(doctorId);
    if (!existing) {
      res.status(404).json({ error: 'Doctor not found.' });
      return;
    }
    if (existing.createdById !== req.authUser!.id) {
      res.status(403).json({ error: 'Only the creator can modify this doctor.' });
      return;
    }
    await deleteDoctor(doctorId);
    res.status(204).send();
  } catch (error) {
    sendServerError(res, 'Failed to delete doctor.', error);
  }
});

// ---------------------------------------------------------------------------
// 4. Patient-Doctor Mapping APIs
// ---------------------------------------------------------------------------

app.post('/api/mappings/', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = validateMappingInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message, details: parsed.errors });
    return;
  }

  try {
    const patient = await getPatientById(parsed.data.patientId);
    if (!patient) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }
    if (patient.createdById !== req.authUser!.id) {
      res.status(403).json({ error: 'You can only assign doctors to your own patients.' });
      return;
    }

    const doctor = await getDoctorById(parsed.data.doctorId);
    if (!doctor) {
      res.status(404).json({ error: 'Doctor not found.' });
      return;
    }

    const mapping = await createMapping({
      patientId: parsed.data.patientId,
      doctorId: parsed.data.doctorId,
      assignedById: req.authUser!.id,
      notes: parsed.data.notes,
    });
    res.status(201).json(mapping);
  } catch (error) {
    sendServerError(res, 'Failed to create patient-doctor mapping.', error);
  }
});

app.get('/api/mappings/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await getAllMappingsForUser(req.authUser!.id);
    res.status(200).json(rows);
  } catch (error) {
    sendServerError(res, 'Failed to retrieve mappings.', error);
  }
});

app.get('/api/mappings/:patientId/', requireAuth, async (req: AuthRequest, res: Response) => {
  const patientId = parsePositiveIntId(req.params['patientId']);
  if (!patientId) {
    res.status(400).json({ error: 'Invalid patient ID.' });
    return;
  }

  try {
    const patient = await getPatientById(patientId);
    if (!patient) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }
    if (patient.createdById !== req.authUser!.id) {
      res.status(403).json({ error: 'You do not have permission to view mappings for this patient.' });
      return;
    }
    const assignedDoctors = await getMappingsByPatientId(patientId);
    res.status(200).json({
      patient_id: patient.id,
      patient_name: patient.name,
      assigned_doctors: assignedDoctors,
    });
  } catch (error) {
    sendServerError(res, 'Failed to retrieve assigned doctors.', error);
  }
});

app.delete('/api/mappings/:id/', requireAuth, async (req: AuthRequest, res: Response) => {
  const mappingId = parsePositiveIntId(req.params['id']);
  if (!mappingId) {
    res.status(400).json({ error: 'Invalid mapping ID.' });
    return;
  }

  try {
    const mapping = await getMappingByIdWithOwner(mappingId);
    if (!mapping) {
      res.status(404).json({ error: 'Patient-doctor mapping not found.' });
      return;
    }
    if (mapping.patientCreatedById !== req.authUser!.id) {
      res.status(403).json({ error: 'You do not have permission to remove this mapping.' });
      return;
    }
    await deleteMapping(mappingId);
    res.status(204).send();
  } catch (error) {
    sendServerError(res, 'Failed to remove mapping.', error);
  }
});

// ---------------------------------------------------------------------------
// 5. Read-only Django Assignment Source Viewer Endpoint
// ---------------------------------------------------------------------------

const DJANGO_DIR = path.resolve(process.env.VERCEL ? process.cwd() : __dirname, 'django_backend');

function collectDjangoFiles(dir: string, acc: { path: string; content: string }[]) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '__pycache__' || entry.name.startsWith('.')) continue;
    const full = path.resolve(dir, entry.name);
    if (!full.startsWith(DJANGO_DIR + path.sep)) continue;
    if (entry.isDirectory()) {
      collectDjangoFiles(full, acc);
    } else if (entry.isFile()) {
      const rel = path.relative(DJANGO_DIR, full).replace(/\\/g, '/');
      acc.push({
        path: rel,
        content: fs.readFileSync(full, 'utf8'),
      });
    }
  }
}

app.get('/api/django-files/', (_req: Request, res: Response) => {
  try {
    const files: { path: string; content: string }[] = [];
    collectDjangoFiles(DJANGO_DIR, files);
    files.sort((a, b) => a.path.localeCompare(b.path));
    res.status(200).json({ files });
  } catch (error) {
    sendServerError(res, 'Failed to load Django project files.', error);
  }
});

app.get('/api/health/', (_req: Request, res: Response) => {
  res.status(200).json({
    ok: true,
    runtime: process.env['VERCEL'] ? 'vercel' : 'node',
    hasDatabaseUrl: Boolean(process.env['DATABASE_URL']),
    hasSqlHost: Boolean(process.env['SQL_HOST']),
  });
});

// Unknown /api/* routes return JSON 404 instead of SPA HTML
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use(
  (
    err: unknown,
    _req: Request,
    res: Response,
    _next: express.NextFunction,
  ) => {
    console.error('Express middleware error:', err);
    if (res.headersSent) return;
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    res.status(500).json({ error: 'Internal server error.' });
  },
);

async function startServer() {
  if (process.env['NODE_ENV'] !== 'production') {
    const vitePkg = 'vite';
    const { createServer: createViteServer } = (await import(
      /* @vite-ignore */ vitePkg
    )) as typeof import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distFolder = 'dist';
    const distDir = path.resolve(__dirname, distFolder);
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CarePulse Healthcare Backend running on http://0.0.0.0:${PORT}`);
  });
}

export default function handler(req: Request, res: Response) {
  try {
    return app(req, res);
  } catch (err) {
    console.error('Unhandled serverless invocation error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Serverless function execution failed.' });
    }
  }
}

if (!process.env.VERCEL) void startServer();
