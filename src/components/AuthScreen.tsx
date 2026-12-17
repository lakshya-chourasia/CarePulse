import { useState, type FormEvent } from 'react';
import { Lock, Mail, ShieldCheck, UserPlus, LogIn } from 'lucide-react';
import { ApiError, fetchCurrentUser, loginUser, registerUser } from '../services/api.ts';
import { activeFirebaseProjectId, signInWithGoogle } from '../lib/firebase.ts';
import type { AuthUser } from '../types/healthcare.ts';

interface AuthScreenProps {
  onAuthenticated: (user: AuthUser, token: string, refreshToken: string | null) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});
    setLoading(true);

    try {
      if (mode === 'register') {
        const res = await registerUser({ name, email, password });
        onAuthenticated(res.user, res.access, res.refresh);
      } else {
        const res = await loginUser({ email, password });
        onAuthenticated(res.user, res.access, res.refresh);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        if (err.details) setFieldErrors(err.details);
      } else {
        setErrorMessage('Unable to complete authentication request.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setErrorMessage(null);
    setFieldErrors({});
    setGoogleLoading(true);
    try {
      const cred = await signInWithGoogle();
      const idToken = await cred.user.getIdToken();
      const me = await fetchCurrentUser(idToken);
      onAuthenticated(me.user, idToken, null);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      if (code === 'auth/unauthorized-domain') {
        setErrorMessage(
          `Domain "${window.location.hostname}" is not authorized for Firebase project "${activeFirebaseProjectId}".`,
        );
      } else {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Google sign-in was cancelled or could not be verified.',
        );
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  function fillSampleClinician() {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    setMode('register');
    setName('Dr. Priya Nair');
    setEmail(`priya.nair.${suffix}@carepulse.org`);
    setPassword('ClinicalPass!2026');
    setErrorMessage(null);
    setFieldErrors({});
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-6 sm:py-10 px-3.5 sm:px-8">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
        <section className="order-2 lg:order-1 lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 text-teal-700 font-semibold text-sm">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              <span>CarePulse Clinical Backend</span>
            </div>
            <h1 className="mt-4 sm:mt-5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              PostgreSQL Healthcare API & Operations Console
            </h1>
            <p className="mt-2.5 sm:mt-3 text-slate-600 text-sm sm:text-base leading-relaxed">
              Manage patient records, physician directories, and clinical care mappings
              over JWT-authenticated REST endpoints persisted in PostgreSQL.
            </p>

            <div className="mt-6 sm:mt-8 border-t border-slate-200 pt-5 sm:pt-6 space-y-3.5 sm:space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4 text-sm">
                <span className="font-medium text-slate-900">Authentication</span>
                <span className="font-mono text-xs text-slate-600">
                  POST /api/auth/register/ · /login/
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4 text-sm border-t border-slate-100 pt-3">
                <span className="font-medium text-slate-900">Patient Records</span>
                <span className="font-mono text-xs text-slate-600">
                  GET · POST · PUT · DELETE /api/patients/
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4 text-sm border-t border-slate-100 pt-3">
                <span className="font-medium text-slate-900">Doctor Directory</span>
                <span className="font-mono text-xs text-slate-600">
                  GET · POST · PUT · DELETE /api/doctors/
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4 text-sm border-t border-slate-100 pt-3">
                <span className="font-medium text-slate-900">Care Mappings</span>
                <span className="font-mono text-xs text-slate-600">
                  GET · POST · DELETE /api/mappings/
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>PostgreSQL Relational Persistence</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span>Django DRF Assignment Included</span>
          </div>
        </section>

        <section className="order-1 lg:order-2 lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 bg-slate-100 rounded-lg" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setErrorMessage(null);
                  setFieldErrors({});
                }}
                className={`px-3.5 py-2 sm:py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setErrorMessage(null);
                  setFieldErrors({});
                }}
                className={`px-3.5 py-2 sm:py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
            </div>

            <button
              type="button"
              onClick={fillSampleClinician}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 underline underline-offset-2 whitespace-nowrap shrink-0 py-1"
            >
              Fill Sample Details
            </button>
          </div>

          <h2 className="mt-5 sm:mt-6 text-xl font-semibold text-slate-900">
            {mode === 'register' ? 'Register Clinician Account' : 'Sign In with JWT'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {mode === 'register'
              ? 'Issues signed access and refresh JWT tokens stored in memory.'
              : 'Authenticate against PostgreSQL to receive an active Bearer token.'}
          </p>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 sm:mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-sm font-medium text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dr. Priya Nair"
                  required
                  className="mt-1.5 w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus:border-teal-600"
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-medium text-slate-700"
              >
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="clinician@hospital.org"
                  required
                  className="w-full pl-10 pr-3.5 py-2.5 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus:border-teal-600"
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  required
                  className="w-full pl-10 pr-3.5 py-2.5 text-base sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus:border-teal-600"
                />
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {mode === 'register' ? (
                <>
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>{loading ? 'Creating Account...' : 'Register & Issue JWT'}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>{loading ? 'Signing In...' : 'Sign In with JWT'}</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-5 relative flex items-center justify-center">
            <div className="border-t border-slate-200 w-full" />
            <span className="bg-white px-3 text-xs text-slate-500 whitespace-nowrap">
              or continue with
            </span>
            <div className="border-t border-slate-200 w-full" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading || googleLoading}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <span>{googleLoading ? 'Connecting Google...' : 'Sign In with Google'}</span>
          </button>
        </section>
      </div>
    </div>
  );
}
