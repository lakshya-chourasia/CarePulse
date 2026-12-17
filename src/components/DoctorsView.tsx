import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  ApiError,
  createDoctorRecord,
  deleteDoctorRecord,
  updateDoctorRecord,
} from '../services/api.ts';
import type { Doctor } from '../types/healthcare.ts';

interface DoctorsViewProps {
  token: string;
  doctors: Doctor[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  isCreateOpen: boolean;
  onOpenCreate: () => void;
  onCloseCreate: () => void;
}

interface DoctorFormState {
  name: string;
  email: string;
  phone: string;
  specialization: string;
  licenseNumber: string;
  experienceYears: string;
  hospitalName: string;
}

const emptyForm: DoctorFormState = {
  name: '',
  email: '',
  phone: '',
  specialization: '',
  licenseNumber: '',
  experienceYears: '5',
  hospitalName: '',
};

export function DoctorsView({
  token,
  doctors,
  loading,
  onRefresh,
  isCreateOpen,
  onOpenCreate,
  onCloseCreate,
}: DoctorsViewProps) {
  const [search, setSearch] = useState('');
  const [specFilter, setSpecFilter] = useState('All');
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [form, setForm] = useState<DoctorFormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const specializations = useMemo(() => {
    const set = new Set<string>();
    doctors.forEach((d) => set.add(d.specialization));
    return ['All', ...Array.from(set).sort()];
  }, [doctors]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((d) => {
      if (specFilter !== 'All' && d.specialization !== specFilter) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q) ||
        d.licenseNumber.toLowerCase().includes(q) ||
        d.email.toLowerCase().includes(q)
      );
    });
  }, [doctors, search, specFilter]);

  const modalVisible = isCreateOpen || editingDoctor !== null;

  function openEdit(doctor: Doctor) {
    setFormError(null);
    setEditingDoctor(doctor);
    setForm({
      name: doctor.name,
      email: doctor.email,
      phone: doctor.phone,
      specialization: doctor.specialization,
      licenseNumber: doctor.licenseNumber,
      experienceYears: String(doctor.experienceYears),
      hospitalName: doctor.hospitalName ?? '',
    });
  }

  function closeModal() {
    setEditingDoctor(null);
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
        email: form.email,
        phone: form.phone,
        specialization: form.specialization,
        license_number: form.licenseNumber,
        experience_years: Number.parseInt(form.experienceYears || '0', 10),
        hospital_name: form.hospitalName || undefined,
      };
      if (editingDoctor) {
        await updateDoctorRecord(token, editingDoctor.id, payload);
      } else {
        await createDoctorRecord(token, payload);
      }
      await onRefresh();
      closeModal();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : 'Unable to save doctor record.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(doctor: Doctor) {
    setBannerError(null);
    try {
      await deleteDoctorRecord(token, doctor.id);
      await onRefresh();
    } catch (err) {
      setBannerError(
        err instanceof ApiError ? err.message : 'Unable to delete doctor record.',
      );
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
            aria-label="Search doctors"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by doctor name, specialization, or license..."
            className="w-full pl-10 pr-3.5 py-2.5 sm:py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus:border-teal-600"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label htmlFor="spec-filter" className="text-xs font-medium text-slate-600 shrink-0">
            Specialty
          </label>
          <select
            id="spec-filter"
            value={specFilter}
            onChange={(e) => setSpecFilter(e.target.value)}
            className="flex-1 sm:flex-none min-w-0 px-3 py-2 sm:py-1.5 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            {specializations.map((spec) => (
              <option key={spec} value={spec}>
                {spec}
              </option>
            ))}
          </select>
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
              {doctors.length === 0
                ? 'No doctors registered yet'
                : 'No matching doctors'}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
              {doctors.length === 0
                ? 'Add physicians to your directory so patients can be assigned to specialists.'
                : 'Try adjusting your search term or specialization filter.'}
            </p>
            {doctors.length === 0 && (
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
                <span>Add First Doctor</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-slate-200">
              {filtered.map((doctor) => (
                <article key={doctor.id} className="p-4 space-y-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900 text-base truncate">
                      {doctor.name}
                    </h3>
                    <div className="mt-0.5 text-xs text-slate-700">
                      {doctor.specialization}
                      {doctor.hospitalName ? ` · ${doctor.hospitalName}` : ''}
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="font-mono text-slate-700 tabular-nums">
                      #{doctor.id} · {doctor.licenseNumber} · {doctor.experienceYears} yrs
                    </div>
                    <div className="break-all">{doctor.email}</div>
                    <div className="font-mono tabular-nums text-slate-500">{doctor.phone}</div>
                  </div>

                  <div className="pt-1 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(doctor)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(doctor)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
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
                    <th className="py-3 px-4">Doctor</th>
                    <th className="py-3 px-4">Specialization</th>
                    <th className="py-3 px-4">License & Experience</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filtered.map((doctor) => (
                    <tr key={doctor.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                        #{doctor.id}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        <div>{doctor.name}</div>
                        {doctor.hospitalName && (
                          <div className="text-xs font-normal text-slate-500">
                            {doctor.hospitalName}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{doctor.specialization}</td>
                      <td className="py-3 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                        <span className="font-mono text-xs">{doctor.licenseNumber}</span>
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span>{doctor.experienceYears} yrs</span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        <div className="text-xs">{doctor.email}</div>
                        <div className="font-mono text-xs text-slate-500 tabular-nums">
                          {doctor.phone}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(doctor)}
                            aria-label={`Edit ${doctor.name}`}
                            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(doctor)}
                            aria-label={`Delete ${doctor.name}`}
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
          aria-labelledby="doctor-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-lg max-h-[92dvh] overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <h2 id="doctor-modal-title" className="text-lg font-semibold text-slate-900">
                {editingDoctor ? 'Update Doctor Profile' : 'Add New Doctor'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close doctor dialog"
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
                    htmlFor="doctor-name"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Doctor Name
                  </label>
                  <input
                    id="doctor-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Dr. Elena Rostova"
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="doctor-email"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Email
                  </label>
                  <input
                    id="doctor-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="elena.rostova@hospital.org"
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="doctor-phone"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Phone
                  </label>
                  <input
                    id="doctor-phone"
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+1-555-0199"
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="doctor-spec"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Specialization
                  </label>
                  <input
                    id="doctor-spec"
                    type="text"
                    required
                    value={form.specialization}
                    onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                    placeholder="Cardiology"
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="doctor-license"
                    className="block text-sm font-medium text-slate-700"
                  >
                    License Number
                  </label>
                  <input
                    id="doctor-license"
                    type="text"
                    required
                    value={form.licenseNumber}
                    onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                    placeholder="MD-44821"
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="doctor-exp"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Experience (Years)
                  </label>
                  <input
                    id="doctor-exp"
                    type="number"
                    min={0}
                    max={80}
                    required
                    value={form.experienceYears}
                    onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                    className="mt-1 w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="doctor-hospital"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Hospital / Clinic (Optional)
                  </label>
                  <input
                    id="doctor-hospital"
                    type="text"
                    value={form.hospitalName}
                    onChange={(e) => setForm({ ...form, hospitalName: e.target.value })}
                    placeholder="Metro Heart Institute"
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
                    : editingDoctor
                      ? 'Save Changes'
                      : 'Add Doctor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
