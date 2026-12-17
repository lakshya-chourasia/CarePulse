import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, KeyRound, Mail, ShieldCheck, UserCheck } from 'lucide-react';
import { ApiError, fetchCurrentUser, updateCurrentUserProfile } from '../services/api.ts';
import type { AuthUser } from '../types/healthcare.ts';

interface ProfileViewProps {
  user: AuthUser;
  token: string;
  patientCount: number;
  doctorCount: number;
  mappingCount: number;
  onUserUpdated: (user: AuthUser) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDate(iso?: string): string {
  if (!iso) return 'Current session';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Current session';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ProfileView({
  user,
  token,
  patientCount,
  doctorCount,
  mappingCount,
  onUserUpdated,
}: ProfileViewProps) {
  const [nameInput, setNameInput] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  useEffect(() => {
    setNameInput(user.name);
  }, [user.name]);

  useEffect(() => {
    let active = true;
    fetchCurrentUser(token)
      .then((res) => {
        if (active && res.user) {
          onUserUpdated(res.user);
        }
      })
      .catch(() => {
        // Keep current in-memory user if background refresh fails
      });
    return () => {
      active = false;
    };
  }, [token, onUserUpdated]);

  async function handleUpdateName(e: FormEvent) {
    e.preventDefault();
    setSaveMessage(null);
    setSaveError(null);
    setSaving(true);
    try {
      const res = await updateCurrentUserProfile(token, { name: nameInput });
      onUserUpdated(res.user);
      setSaveMessage('Profile name updated in PostgreSQL.');
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : 'Unable to update profile name.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function copyToken() {
    await navigator.clipboard.writeText(token);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 1800);
  }

  const providerLabel =
    user.authProvider === 'firebase' ? 'Google Sign-In (Firebase Auth)' : 'JWT Email & Password';

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header Summary Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
          <div
            aria-hidden="true"
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-teal-700 text-white font-bold text-base sm:text-lg flex items-center justify-center shrink-0"
          >
            {getInitials(user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg sm:text-xl font-semibold text-slate-900 truncate">
              {user.name}
            </h2>
            <div className="mt-1 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1 sm:gap-2 text-xs sm:text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span className="break-all">{user.email}</span>
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                <span>{providerLabel}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="text-left sm:text-right shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 flex sm:block items-baseline justify-between">
          <div className="text-xs font-medium text-slate-500">Account ID</div>
          <div className="sm:mt-0.5 text-base sm:text-lg font-mono font-semibold text-slate-900 tabular-nums">
            #{user.id}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Structured Profile Details */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Profile Details
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 font-mono">
                GET /api/auth/me/
              </p>
            </div>
            <UserCheck className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
          </div>

          <dl className="divide-y divide-slate-200 text-sm">
            <div className="px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-slate-500 shrink-0">Full Name</dt>
              <dd className="font-medium text-slate-900 sm:text-right">{user.name}</dd>
            </div>
            <div className="px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-slate-500 shrink-0">Email Address</dt>
              <dd className="font-mono text-xs sm:text-sm text-slate-900 break-all sm:text-right">
                {user.email}
              </dd>
            </div>
            <div className="px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-slate-500 shrink-0">Account Identifier</dt>
              <dd className="font-mono text-xs text-slate-700 tabular-nums break-all sm:text-right">
                #{user.id} {user.uid ? `· ${user.uid}` : ''}
              </dd>
            </div>
            <div className="px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-slate-500 shrink-0">Authentication Method</dt>
              <dd className="text-slate-900 sm:text-right">{providerLabel}</dd>
            </div>
            <div className="px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-slate-500 shrink-0">Member Since</dt>
              <dd className="text-slate-900 tabular-nums sm:text-right">
                {formatDate(user.created_at)}
              </dd>
            </div>
            <div className="px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="text-slate-500 shrink-0">Workspace Records Owned</dt>
              <dd className="text-slate-900 tabular-nums sm:text-right">
                {patientCount} patients · {doctorCount} doctors · {mappingCount} mappings
              </dd>
            </div>
          </dl>
        </section>

        {/* Edit Profile & Active Session Token */}
        <div className="lg:col-span-5 space-y-4 sm:space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
            <h3 className="text-base font-semibold text-slate-900">Edit Profile</h3>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              PUT /api/auth/me/
            </p>

            {saveError && (
              <div
                role="alert"
                className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
              >
                {saveError}
              </div>
            )}

            {saveMessage && (
              <div
                role="status"
                className="mt-4 p-3 rounded-lg bg-green-50 border border-green-200 text-sm text-green-800"
              >
                {saveMessage}
              </div>
            )}

            <form onSubmit={handleUpdateName} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="profile-display-name"
                  className="block text-sm font-medium text-slate-700"
                >
                  Display Name
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={150}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 sm:py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus:border-teal-600"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-email-readonly"
                  className="block text-sm font-medium text-slate-700"
                >
                  Registered Email
                </label>
                <input
                  id="profile-email-readonly"
                  type="email"
                  value={user.email}
                  disabled
                  className="mt-1.5 w-full px-3.5 py-2.5 sm:py-2 text-base sm:text-sm bg-slate-50 text-slate-500 border border-slate-200 rounded-lg cursor-not-allowed"
                />
              </div>

              <button
                type="submit"
                disabled={saving || nameInput.trim() === user.name}
                className="w-full px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                {saving ? 'Saving...' : 'Save Profile Name'}
              </button>
            </form>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-teal-700" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Active Bearer Token
                </h3>
              </div>
              <button
                type="button"
                onClick={copyToken}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-md transition-colors whitespace-nowrap"
              >
                {copiedToken ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Token</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Held strictly in application memory and sent via the{' '}
              <code className="font-mono text-slate-800">Authorization: Bearer</code>{' '}
              header for all patient, doctor, and mapping requests.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
