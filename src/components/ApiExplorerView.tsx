import { useState } from 'react';
import { Play, Copy, Check } from 'lucide-react';
import { runRawApiRequest } from '../services/api.ts';

interface ApiExplorerViewProps {
  token: string;
  onDataChanged: () => Promise<void>;
}

interface EndpointPreset {
  id: string;
  group: 'Authentication' | 'Patients' | 'Doctors' | 'Mappings';
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  label: string;
  defaultBody: string;
  requiresAuth: boolean;
}

const ENDPOINT_PRESETS: EndpointPreset[] = [
  {
    id: 'auth-register',
    group: 'Authentication',
    method: 'POST',
    path: '/api/auth/register/',
    label: 'Register a new user',
    requiresAuth: false,
    defaultBody: JSON.stringify(
      {
        name: 'Dr. Kavita Rao',
        email: 'kavita.rao@clinic.org',
        password: 'SecurePassword!2026',
      },
      null,
      2,
    ),
  },
  {
    id: 'auth-login',
    group: 'Authentication',
    method: 'POST',
    path: '/api/auth/login/',
    label: 'Log in and obtain JWT token',
    requiresAuth: false,
    defaultBody: JSON.stringify(
      {
        email: 'kavita.rao@clinic.org',
        password: 'SecurePassword!2026',
      },
      null,
      2,
    ),
  },
  {
    id: 'patients-list',
    group: 'Patients',
    method: 'GET',
    path: '/api/patients/',
    label: 'List authenticated user patients',
    requiresAuth: true,
    defaultBody: '',
  },
  {
    id: 'patients-create',
    group: 'Patients',
    method: 'POST',
    path: '/api/patients/',
    label: 'Create a new patient',
    requiresAuth: true,
    defaultBody: JSON.stringify(
      {
        name: 'Aarav Mehta',
        age: 34,
        gender: 'Male',
        email: 'aarav.mehta@example.com',
        phone: '+1-555-0142',
        address: '42 Cedar Avenue',
        blood_group: 'O+',
        medical_history: 'Seasonal allergies',
      },
      null,
      2,
    ),
  },
  {
    id: 'patients-detail',
    group: 'Patients',
    method: 'GET',
    path: '/api/patients/1/',
    label: 'Get specific patient details',
    requiresAuth: true,
    defaultBody: '',
  },
  {
    id: 'patients-update',
    group: 'Patients',
    method: 'PUT',
    path: '/api/patients/1/',
    label: 'Update patient details',
    requiresAuth: true,
    defaultBody: JSON.stringify(
      {
        name: 'Aarav Mehta',
        age: 35,
        gender: 'Male',
        phone: '+1-555-0142',
        address: '42 Cedar Avenue, Suite 2',
        blood_group: 'O+',
      },
      null,
      2,
    ),
  },
  {
    id: 'patients-delete',
    group: 'Patients',
    method: 'DELETE',
    path: '/api/patients/1/',
    label: 'Delete patient record',
    requiresAuth: true,
    defaultBody: '',
  },
  {
    id: 'doctors-list',
    group: 'Doctors',
    method: 'GET',
    path: '/api/doctors/',
    label: 'Retrieve all doctors',
    requiresAuth: true,
    defaultBody: '',
  },
  {
    id: 'doctors-create',
    group: 'Doctors',
    method: 'POST',
    path: '/api/doctors/',
    label: 'Add a new doctor',
    requiresAuth: true,
    defaultBody: JSON.stringify(
      {
        name: 'Dr. Elena Rostova',
        email: 'elena.rostova@hospital.org',
        phone: '+1-555-0199',
        specialization: 'Cardiology',
        license_number: 'MD-44821',
        experience_years: 12,
        hospital_name: 'Metro Heart Institute',
      },
      null,
      2,
    ),
  },
  {
    id: 'doctors-detail',
    group: 'Doctors',
    method: 'GET',
    path: '/api/doctors/1/',
    label: 'Get specific doctor details',
    requiresAuth: true,
    defaultBody: '',
  },
  {
    id: 'doctors-update',
    group: 'Doctors',
    method: 'PUT',
    path: '/api/doctors/1/',
    label: 'Update doctor details',
    requiresAuth: true,
    defaultBody: JSON.stringify(
      {
        name: 'Dr. Elena Rostova',
        email: 'elena.rostova@hospital.org',
        phone: '+1-555-0199',
        specialization: 'Interventional Cardiology',
        license_number: 'MD-44821',
        experience_years: 13,
      },
      null,
      2,
    ),
  },
  {
    id: 'doctors-delete',
    group: 'Doctors',
    method: 'DELETE',
    path: '/api/doctors/1/',
    label: 'Delete doctor record',
    requiresAuth: true,
    defaultBody: '',
  },
  {
    id: 'mappings-list',
    group: 'Mappings',
    method: 'GET',
    path: '/api/mappings/',
    label: 'List all patient-doctor mappings',
    requiresAuth: true,
    defaultBody: '',
  },
  {
    id: 'mappings-create',
    group: 'Mappings',
    method: 'POST',
    path: '/api/mappings/',
    label: 'Assign a doctor to a patient',
    requiresAuth: true,
    defaultBody: JSON.stringify(
      {
        patient_id: 1,
        doctor_id: 1,
        notes: 'Primary cardiac consultation',
      },
      null,
      2,
    ),
  },
  {
    id: 'mappings-by-patient',
    group: 'Mappings',
    method: 'GET',
    path: '/api/mappings/1/',
    label: 'Get doctors assigned to patient',
    requiresAuth: true,
    defaultBody: '',
  },
  {
    id: 'mappings-delete',
    group: 'Mappings',
    method: 'DELETE',
    path: '/api/mappings/1/',
    label: 'Remove doctor from patient',
    requiresAuth: true,
    defaultBody: '',
  },
];

export function ApiExplorerView({ token, onDataChanged }: ApiExplorerViewProps) {
  const [selectedId, setSelectedId] = useState<string>('patients-list');
  const [method, setMethod] = useState<string>('GET');
  const [path, setPath] = useState<string>('/api/patients/');
  const [bodyText, setBodyText] = useState<string>('');
  const [attachBearer, setAttachBearer] = useState<boolean>(true);
  const [running, setRunning] = useState<boolean>(false);
  const [copiedToken, setCopiedToken] = useState<boolean>(false);
  const [result, setResult] = useState<{
    status: number;
    statusText: string;
    durationMs: number;
    body: string;
  } | null>(null);

  function selectPreset(preset: EndpointPreset) {
    setSelectedId(preset.id);
    setMethod(preset.method);
    setPath(preset.path);
    setBodyText(preset.defaultBody);
    setAttachBearer(preset.requiresAuth);
    setResult(null);
  }

  async function handleExecute() {
    setRunning(true);
    try {
      const res = await runRawApiRequest(
        method,
        path,
        bodyText,
        attachBearer ? token : null,
      );
      setResult(res);
      if (method !== 'GET' && res.status >= 200 && res.status < 300) {
        await onDataChanged();
      }
    } finally {
      setRunning(false);
    }
  }

  async function copyBearerToken() {
    await navigator.clipboard.writeText(token);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 1800);
  }

  const groups = ['Authentication', 'Patients', 'Doctors', 'Mappings'] as const;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-4 sm:space-y-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">REST Endpoints (16)</h2>
          <button
            type="button"
            onClick={copyBearerToken}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap py-1"
          >
            {copiedToken ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copied JWT</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy JWT</span>
              </>
            )}
          </button>
        </div>

        {/* Mobile Preset Picker */}
        <div className="lg:hidden">
          <label
            htmlFor="mobile-endpoint-preset"
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            Endpoint Preset
          </label>
          <select
            id="mobile-endpoint-preset"
            value={selectedId}
            onChange={(e) => {
              const found = ENDPOINT_PRESETS.find((p) => p.id === e.target.value);
              if (found) selectPreset(found);
            }}
            className="w-full px-3 py-2.5 text-base bg-white border border-slate-300 rounded-lg font-mono focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            {groups.map((group) => (
              <optgroup key={group} label={group}>
                {ENDPOINT_PRESETS.filter((p) => p.group === group).map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.method} {preset.path} — {preset.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Desktop Endpoint Tree */}
        <div className="hidden lg:block space-y-4">
          {groups.map((group) => (
            <div key={group}>
              <h3 className="text-xs font-semibold text-slate-500 mb-2">{group}</h3>
              <div className="space-y-1">
                {ENDPOINT_PRESETS.filter((p) => p.group === group).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => selectPreset(preset)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors flex items-center gap-2.5 ${
                      selectedId === preset.id
                        ? 'bg-teal-50 text-teal-900 font-medium'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="font-mono font-semibold w-12 shrink-0 text-[11px]">
                      {preset.method}
                    </span>
                    <span className="font-mono truncate">{preset.path}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </aside>

      <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
          <div className="flex gap-2.5 sm:contents">
            <select
              aria-label="HTTP method"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="px-3 py-2.5 sm:py-2 text-base sm:text-sm font-mono font-semibold bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 shrink-0"
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
            </select>

            <input
              type="text"
              aria-label="Request endpoint path"
              value={path}
              onChange={(e) => setPath(e.target.value)}
              className="flex-1 min-w-0 px-3.5 py-2.5 sm:py-2 text-base sm:text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            />
          </div>

          <button
            type="button"
            onClick={handleExecute}
            disabled={running}
            className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 sm:py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>{running ? 'Sending...' : 'Send Request'}</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={attachBearer}
              onChange={(e) => setAttachBearer(e.target.checked)}
              className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>Include Authorization: Bearer JWT header</span>
          </label>
          <span className="font-mono text-slate-500">Content-Type: application/json</span>
        </div>

        {method !== 'GET' && method !== 'DELETE' && (
          <div>
            <label
              htmlFor="api-json-body"
              className="block text-xs font-semibold text-slate-600 mb-1.5"
            >
              JSON Request Payload
            </label>
            <textarea
              id="api-json-body"
              rows={8}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              className="w-full p-3.5 text-base sm:text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            />
          </div>
        )}

        <div className="border-t border-slate-200 pt-4 sm:pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <h3 className="text-sm font-semibold text-slate-900">Response</h3>
            {result && (
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                <span
                  className={
                    result.status >= 200 && result.status < 300
                      ? 'text-green-700 font-semibold'
                      : result.status >= 400
                        ? 'text-red-700 font-semibold'
                        : 'text-amber-700 font-semibold'
                  }
                >
                  HTTP {result.status} {result.statusText}
                </span>
                <span className="text-slate-400" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-600">{result.durationMs} ms</span>
              </div>
            )}
          </div>

          <pre className="p-3.5 sm:p-4 bg-slate-950 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto max-h-96">
            {result
              ? result.body
              : 'Select an endpoint and tap Send Request to inspect the live PostgreSQL response.'}
          </pre>
        </div>
      </section>
    </div>
  );
}
