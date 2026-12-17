import { useState, type FormEvent } from 'react';
import { Link2, Trash2 } from 'lucide-react';
import {
  ApiError,
  createMappingRecord,
  deleteMappingRecord,
  fetchPatientMappings,
} from '../services/api.ts';
import type {
  Doctor,
  MappingRecord,
  Patient,
  PatientMappingsResponse,
} from '../types/healthcare.ts';

interface MappingsViewProps {
  token: string;
  patients: Patient[];
  doctors: Doctor[];
  mappings: MappingRecord[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export function MappingsView({
  token,
  patients,
  doctors,
  mappings,
  loading,
  onRefresh,
}: MappingsViewProps) {
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [filterPatientId, setFilterPatientId] = useState<string>('all');
  const [patientLookup, setPatientLookup] = useState<PatientMappingsResponse | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  async function handleAssign(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    const pId = Number.parseInt(selectedPatientId, 10);
    const dId = Number.parseInt(selectedDoctorId, 10);
    if (!pId || !dId) {
      setErrorMessage('Select both a patient and a doctor before assigning.');
      return;
    }

    setSubmitting(true);
    try {
      await createMappingRecord(token, {
        patient_id: pId,
        doctor_id: dId,
        notes: notes.trim() || undefined,
      });
      setNotes('');
      await onRefresh();
      if (filterPatientId !== 'all' && Number.parseInt(filterPatientId, 10) === pId) {
        const res = await fetchPatientMappings(token, pId);
        setPatientLookup(res);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Unable to assign doctor to patient.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFilterChange(value: string) {
    setFilterPatientId(value);
    setErrorMessage(null);
    if (value === 'all') {
      setPatientLookup(null);
      return;
    }
    const pId = Number.parseInt(value, 10);
    if (!pId) return;
    setLookupLoading(true);
    try {
      const res = await fetchPatientMappings(token, pId);
      setPatientLookup(res);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Unable to load patient mappings.',
      );
    } finally {
      setLookupLoading(false);
    }
  }

  async function handleRemove(mappingId: number) {
    setErrorMessage(null);
    try {
      await deleteMappingRecord(token, mappingId);
      await onRefresh();
      if (filterPatientId !== 'all') {
        const pId = Number.parseInt(filterPatientId, 10);
        if (pId) {
          const res = await fetchPatientMappings(token, pId);
          setPatientLookup(res);
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Unable to remove assignment.',
      );
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Assign Doctor to Patient
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Link a doctor to a patient care team.
            </p>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        <form
          onSubmit={handleAssign}
          className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-4 items-end"
        >
          <div className="md:col-span-4">
            <label
              htmlFor="mapping-patient"
              className="block text-sm font-medium text-slate-700"
            >
              Patient
            </label>
            <select
              id="mapping-patient"
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              disabled={patients.length === 0}
              className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <option value="">
                {patients.length === 0 ? 'No patients available' : 'Select patient...'}
              </option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.id} — {p.name} ({p.age} yrs)
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="mapping-doctor"
              className="block text-sm font-medium text-slate-700"
            >
              Doctor
            </label>
            <select
              id="mapping-doctor"
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              disabled={doctors.length === 0}
              className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <option value="">
                {doctors.length === 0 ? 'No doctors available' : 'Select doctor...'}
              </option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  #{d.id} — {d.name} ({d.specialization})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="mapping-notes"
              className="block text-sm font-medium text-slate-700"
            >
              Notes
            </label>
            <input
              id="mapping-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Primary care"
              className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submitting || patients.length === 0 || doctors.length === 0}
              className="w-full min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Link2 className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Assigning...' : 'Assign'}</span>
            </button>
          </div>
        </form>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900">
              {filterPatientId === 'all'
                ? 'All Patient-Doctor Assignments'
                : `Assigned Doctors for ${patientLookup?.patient_name ?? 'Selected Patient'}`}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {filterPatientId === 'all'
                ? 'Active physician-patient care assignments.'
                : 'Physicians currently assigned to this patient.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            <label htmlFor="filter-by-patient" className="text-xs font-medium text-slate-600 shrink-0">
              Filter by Patient
            </label>
            <select
              id="filter-by-patient"
              value={filterPatientId}
              onChange={(e) => handleFilterChange(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 sm:py-1.5 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <option value="all">All Mappings</option>
              {patients.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  #{p.id} — {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading || lookupLoading ? (
          <div className="p-6 space-y-3" aria-busy="true">
            <div className="h-9 bg-slate-100 rounded animate-pulse" />
            <div className="h-9 bg-slate-100 rounded animate-pulse" />
          </div>
        ) : filterPatientId !== 'all' ? (
          patientLookup && patientLookup.assigned_doctors.length > 0 ? (
            <>
              <div className="md:hidden divide-y divide-slate-200">
                {patientLookup.assigned_doctors.map((item) => (
                  <article key={item.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-mono text-xs text-slate-500 tabular-nums">
                          Mapping #{item.id}
                        </div>
                        <h4 className="font-semibold text-slate-900 text-base truncate">
                          {item.doctorName}
                        </h4>
                        <div className="text-xs text-slate-700">
                          {item.doctorSpecialization}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        aria-label={`Remove mapping ${item.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                    <div className="text-xs text-slate-600 space-y-0.5">
                      <div className="break-all">
                        {item.doctorLicenseNumber} · {item.doctorEmail}
                      </div>
                      {item.notes && (
                        <div className="text-slate-700 pt-1 border-t border-slate-100">
                          Notes: {item.notes}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Mapping ID</th>
                      <th className="py-3 px-4">Doctor</th>
                      <th className="py-3 px-4">Specialization</th>
                      <th className="py-3 px-4">Notes</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {patientLookup.assigned_doctors.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                          #{item.id}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          <div>{item.doctorName}</div>
                          <div className="text-xs font-normal text-slate-500">
                            {item.doctorLicenseNumber} · {item.doctorEmail}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {item.doctorSpecialization}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {item.notes ?? '—'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemove(item.id)}
                            aria-label={`Remove mapping ${item.id}`}
                            className="p-2 text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="p-10 text-center text-sm text-slate-600">
              No doctors are currently assigned to this patient.
            </div>
          )
        ) : mappings.length === 0 ? (
          <div className="p-10 sm:p-12 text-center">
            <h3 className="text-base font-semibold text-slate-900">
              No patient-doctor mappings yet
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
              Create at least one patient and one doctor, then use the form above to link them.
            </p>
          </div>
        ) : (
          <>
            <div className="md:hidden divide-y divide-slate-200">
              {mappings.map((m) => (
                <article key={m.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-mono text-xs text-slate-500 tabular-nums">
                        Mapping #{m.id}
                      </div>
                      <h4 className="font-semibold text-slate-900 text-base truncate">
                        {m.patientName}
                      </h4>
                      <div className="text-xs text-slate-500 tabular-nums">
                        Patient #{m.patientId} · {m.patientAge} yrs · {m.patientGender}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(m.id)}
                      aria-label={`Remove ${m.doctorName} from ${m.patientName}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="pt-2 border-t border-slate-100 text-xs space-y-1">
                    <div className="font-medium text-slate-900">
                      Assigned: {m.doctorName}
                    </div>
                    <div className="text-slate-600">
                      {m.doctorSpecialization} · {m.doctorLicenseNumber}
                    </div>
                    {m.notes && (
                      <div className="text-slate-600">Notes: {m.notes}</div>
                    )}
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Assigned Doctor</th>
                    <th className="py-3 px-4">Notes</th>
                    <th className="py-3 px-4 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {mappings.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                        #{m.id}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        <div>{m.patientName}</div>
                        <div className="text-xs font-normal text-slate-500 tabular-nums">
                          Patient #{m.patientId} · {m.patientAge} yrs · {m.patientGender}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-800">
                        <div className="font-medium">{m.doctorName}</div>
                        <div className="text-xs text-slate-500">
                          {m.doctorSpecialization} · {m.doctorLicenseNumber}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{m.notes ?? '—'}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemove(m.id)}
                          aria-label={`Remove ${m.doctorName} from ${m.patientName}`}
                          className="p-2 text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
