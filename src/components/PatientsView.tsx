import { useMemo, useState, type FormEvent } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  ApiError,
  createPatientRecord,
  deletePatientRecord,
  fetchPatientMappings,
  updatePatientRecord,
} from '../services/api.ts';
import type { Patient, PatientMappingsResponse } from '../types/healthcare.ts';

interface PatientsViewProps {
  token: string;
  patients: Patient[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  isCreateOpen: boolean;
  onOpenCreate: () => void;
  onCloseCreate: () => void;
}

interface PatientFormState {
  name: string;
  age: string;
  gender: 'Male' | 'Female' | 'Other';
  email: string;
  phone: string;
  address: string;
  bloodGroup: string;
  medicalHistory: string;
}

const emptyForm: PatientFormState = {
  name: '',
  age: '',
  gender: 'Male',
  email: '',
  phone: '',
  address: '',
  bloodGroup: '',
  medicalHistory: '',
};

export function PatientsView({
  token,
  patients,
  loading,
  onRefresh,
  isCreateOpen,
  onOpenCreate,
  onCloseCreate,
}: PatientsViewProps) {
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<'All' | 'Male' | 'Female' | 'Other'>('All');
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [form, setForm] = useState<PatientFormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [inspectedPatient, setInspectedPatient] = useState<Patient | null>(null);
  const [assignedDoctors, setAssignedDoctors] = useState<PatientMappingsResponse | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      if (genderFilter !== 'All' && p.gender !== genderFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        (p.email ?? '').toLowerCase().includes(q) ||
        (p.bloodGroup ?? '').toLowerCase().includes(q)
      );
    });
  }, [patients, search, genderFilter]);

  const modalVisible = isCreateOpen || editingPatient !== null;

  function openEditModal(patient: Patient) {
    setFormError(null);
    setEditingPatient(patient);
    setForm({
      name: patient.name,
      age: String(patient.age),
      gender: patient.gender,
      email: patient.email ?? '',
      phone: patient.phone,
      address: patient.address,
      bloodGroup: patient.bloodGroup ?? '',
      medicalHistory: patient.medicalHistory ?? '',
    });
  }

  function closeModal() {
    setEditingPatient(null);
    setForm(emptyForm);
    setFormError(null);
    onCloseCreate();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const payload = {
        name: form.name,
        age: Number.parseInt(form.age, 10),
        gender: form.gender,
        email: form.email || undefined,
        phone: form.phone,
        address: form.address,
        blood_group: form.bloodGroup || undefined,
        medical_history: form.medicalHistory || undefined,
      };
      if (editingPatient) {
        await updatePatientRecord(token, editingPatient.id, payload);
      } else {
        await createPatientRecord(token, payload);
      }
      await onRefresh();
      closeModal();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : 'Unable to save patient record.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(patient: Patient) {
    setBannerError(null);
    try {
      await deletePatientRecord(token, patient.id);
      if (inspectedPatient?.id === patient.id) {
        setInspectedPatient(null);
        setAssignedDoctors(null);
      }
      await onRefresh();
    } catch (err) {
      setBannerError(
        err instanceof ApiError ? err.message : 'Unable to delete patient record.',
      );
    }
  }

  async function handleInspect(patient: Patient) {
    setInspectedPatient(patient);
    setInspectLoading(true);
    setAssignedDoctors(null);
    try {
      const data = await fetchPatientMappings(token, patient.id);
      setAssignedDoctors(data);
    } catch {
      setAssignedDoctors({
        patient_id: patient.id,
        patient_name: patient.name,
        assigned_doctors: [],
      });
    } finally {
      setInspectLoading(false);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search patients"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by patient name, phone, or blood group..."
            className="w-full pl-10 pr-3.5 py-2.5 sm:py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus:border-teal-600"
          />
        </div>

        <div className="w-full sm:w-auto grid grid-cols-4 sm:flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['All', 'Male', 'Female', 'Other'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenderFilter(g)}
              className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 text-center ${
                genderFilter === g
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {bannerError && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
        >
          {bannerError}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3" aria-busy="true">
            <div className="h-9 bg-slate-100 rounded animate-pulse" />
            <div className="h-9 bg-slate-100 rounded animate-pulse" />
            <div className="h-9 bg-slate-100 rounded animate-pulse" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <h3 className="text-base font-semibold text-slate-900">
              {patients.length === 0
                ? 'No patients recorded yet'
                : 'No matching patients'}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
              {patients.length === 0
                ? 'Add your first patient record to store demographics and clinical notes in PostgreSQL.'
                : 'Try adjusting your search query or gender filter.'}
            </p>
            {patients.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  setForm(emptyForm);
                  setFormError(null);
                  onOpenCreate();
                }}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add First Patient</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-slate-200">
              {filtered.map((patient) => (
                <article key={patient.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 text-base truncate">
                        {patient.name}
                      </h3>
                      <div className="mt-0.5 text-xs text-slate-600 tabular-nums">
                        #{patient.id} · {patient.age} yrs · {patient.gender}
                        {patient.bloodGroup ? ` · ${patient.bloodGroup}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="font-mono text-slate-800 tabular-nums">
                      {patient.phone}
                      {patient.email ? ` · ${patient.email}` : ''}
                    </div>
                    <div className="text-slate-500">{patient.address}</div>
                    {patient.medicalHistory && (
                      <div className="text-slate-600 pt-1 border-t border-slate-100">
                        {patient.medicalHistory}
                      </div>
                    )}
                  </div>

                  <div className="pt-1 grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleInspect(patient)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Inspect</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(patient)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(patient)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Demographics</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Address</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filtered.map((patient) => (
                    <tr key={patient.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                        #{patient.id}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        <div>{patient.name}</div>
                        {patient.medicalHistory && (
                          <div className="text-xs font-normal text-slate-500 truncate max-w-xs">
                            {patient.medicalHistory}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                        <span>{patient.age} yrs</span>
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span>{patient.gender}</span>
                        {patient.bloodGroup && (
                          <>
                            <span className="mx-1.5 text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono text-xs text-slate-700">
                              {patient.bloodGroup}
                            </span>
                          </>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        <div className="font-mono text-xs tabular-nums">{patient.phone}</div>
                        {patient.email && (
                          <div className="text-xs text-slate-500">{patient.email}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                        {patient.address}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleInspect(patient)}
                            aria-label={`Inspect ${patient.name}`}
                            className="p-2 text-slate-600 hover:text-teal-700 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(patient)}
                            aria-label={`Edit ${patient.name}`}
                            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(patient)}
                            aria-label={`Delete ${patient.name}`}
                            className="p-2 text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {modalVisible && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="patient-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-lg max-h-[92dvh] overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <h2 id="patient-modal-title" className="text-lg font-semibold text-slate-900">
                {editingPatient ? 'Update Patient Record' : 'Add New Patient'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close patient dialog"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="patient-name"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Full Name
                  </label>
                  <input
                    id="patient-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Aarav Mehta"
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patient-age"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Age
                  </label>
                  <input
                    id="patient-age"
                    type="number"
                    min={0}
                    max={150}
                    required
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    placeholder="34"
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patient-gender"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Gender
                  </label>
                  <select
                    id="patient-gender"
                    value={form.gender}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        gender: e.target.value as 'Male' | 'Female' | 'Other',
                      })
                    }
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="patient-phone"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Phone Number
                  </label>
                  <input
                    id="patient-phone"
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+1-555-0142"
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patient-blood"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Blood Group (Optional)
                  </label>
                  <input
                    id="patient-blood"
                    type="text"
                    value={form.bloodGroup}
                    onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                    placeholder="O+"
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="patient-email"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Email (Optional)
                  </label>
                  <input
                    id="patient-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="aarav.mehta@example.com"
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="patient-address"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Address
                  </label>
                  <input
                    id="patient-address"
                    type="text"
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="42 Cedar Avenue, Suite 4B"
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="patient-history"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Medical History (Optional)
                  </label>
                  <textarea
                    id="patient-history"
                    rows={3}
                    value={form.medicalHistory}
                    onChange={(e) => setForm({ ...form, medicalHistory: e.target.value })}
                    placeholder="Allergies, chronic conditions, or recent notes..."
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 sm:flex-none min-h-[44px] sm:min-h-0 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 sm:flex-none min-h-[44px] sm:min-h-0 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg whitespace-nowrap"
                >
                  {submitting
                    ? 'Saving...'
                    : editingPatient
                      ? 'Save Changes'
                      : 'Create Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {inspectedPatient && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-patient-title"
        >
          <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-lg max-h-[90dvh] overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h2 id="inspect-patient-title" className="text-lg font-semibold text-slate-900">
                  {inspectedPatient.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Patient #{inspectedPatient.id} · {inspectedPatient.age} yrs ·{' '}
                  {inspectedPatient.gender}
                  {inspectedPatient.bloodGroup ? ` · ${inspectedPatient.bloodGroup}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setInspectedPatient(null);
                  setAssignedDoctors(null);
                }}
                aria-label="Close patient details"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Phone</span>
                <span className="font-mono text-slate-900">{inspectedPatient.phone}</span>
              </div>
              {inspectedPatient.email && (
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Email</span>
                  <span className="text-slate-900">{inspectedPatient.email}</span>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Address</span>
                <span className="text-slate-900 text-right">{inspectedPatient.address}</span>
              </div>
              {inspectedPatient.medicalHistory && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="text-xs font-medium text-slate-500">Medical History</span>
                  <p className="mt-1 text-slate-700">{inspectedPatient.medicalHistory}</p>
                </div>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">
                Assigned Doctors (GET /api/mappings/{inspectedPatient.id}/)
              </h3>
              {inspectLoading ? (
                <p className="mt-2 text-xs text-slate-500">Loading assigned doctors...</p>
              ) : assignedDoctors && assignedDoctors.assigned_doctors.length > 0 ? (
                <ul className="mt-3 divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {assignedDoctors.assigned_doctors.map((item) => (
                    <li key={item.id} className="p-3 text-sm flex items-center justify-between">
                      <div>
                        <div className="font-medium text-slate-900">{item.doctorName}</div>
                        <div className="text-xs text-slate-500">
                          {item.doctorSpecialization} · {item.doctorLicenseNumber}
                        </div>
                      </div>
                      <span className="font-mono text-xs text-slate-500">
                        Mapping #{item.id}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-500">
                  No doctors assigned to this patient yet.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
