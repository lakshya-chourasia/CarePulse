import { useCallback, useEffect, useState } from 'react';
import {
  Code2,
  Link2,
  LogOut,
  Menu,
  Plus,
  Stethoscope,
  Terminal,
  User,
  Users,
  X,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen.tsx';
import { PatientsView } from './components/PatientsView.tsx';
import { DoctorsView } from './components/DoctorsView.tsx';
import { MappingsView } from './components/MappingsView.tsx';
import { ApiExplorerView } from './components/ApiExplorerView.tsx';
import { DjangoSourceView } from './components/DjangoSourceView.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { fetchDoctors, fetchMappings, fetchPatients } from './services/api.ts';
import { logOutFirebase } from './lib/firebase.ts';
import type {
  AuthUser,
  Doctor,
  MappingRecord,
  Patient,
  WorkspaceTab,
} from './types/healthcare.ts';

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: typeof Users }[] = [
  { id: 'patients', label: 'Patients', icon: Users },
  { id: 'doctors', label: 'Doctors', icon: Stethoscope },
  { id: 'mappings', label: 'Mappings', icon: Link2 },
  { id: 'api-client', label: 'API Client', icon: Terminal },
  { id: 'django-source', label: 'Django Source', icon: Code2 },
  { id: 'profile', label: 'Profile', icon: User },
];

const TAB_LABELS: Record<WorkspaceTab, string> = {
  patients: 'Patients',
  doctors: 'Doctors',
  mappings: 'Patient-Doctor Mappings',
  'api-client': 'Live API Client',
  'django-source': 'Django DRF Project',
  profile: 'Profile',
};

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('patients');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [mappings, setMappings] = useState<MappingRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [patientCreateOpen, setPatientCreateOpen] = useState(false);
  const [doctorCreateOpen, setDoctorCreateOpen] = useState(false);

  const refreshAllData = useCallback(async () => {
    if (!accessToken) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const [pRows, dRows, mRows] = await Promise.all([
        fetchPatients(accessToken),
        fetchDoctors(accessToken),
        fetchMappings(accessToken),
      ]);
      setPatients(pRows);
      setDoctors(dRows);
      setMappings(mRows);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Unable to sync records from PostgreSQL.',
      );
    } finally {
      setDataLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (accessToken) {
      void refreshAllData();
    }
  }, [accessToken, refreshAllData]);

  function handleAuthenticated(authUser: AuthUser, token: string) {
    setUser(authUser);
    setAccessToken(token);
    setActiveTab('patients');
  }

  async function handleSignOut() {
    if (user?.authProvider === 'firebase') {
      try {
        await logOutFirebase();
      } catch {
        // Ignore sign-out errors
      }
    }
    setUser(null);
    setAccessToken(null);
    setPatients([]);
    setDoctors([]);
    setMappings([]);
  }

  if (!user || !accessToken) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  function renderHeaderAction() {
    if (activeTab === 'patients') {
      return (
        <button
          type="button"
          onClick={() => setPatientCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Patient</span>
        </button>
      );
    }
    if (activeTab === 'doctors') {
      return (
        <button
          type="button"
          onClick={() => setDoctorCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Doctor</span>
        </button>
      );
    }
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            CarePulse
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            aria-label="Open profile details"
            className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <div className="text-sm font-semibold text-slate-900 truncate">
              {user.name}
            </div>
            <div className="text-xs text-slate-500 truncate">{user.email}</div>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-lg font-bold tracking-tight text-slate-900">
                CarePulse
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-md"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label="Mobile navigation drawer">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 text-sm font-medium rounded-lg transition-colors ${
                      active
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-3">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('profile');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <div className="text-sm font-semibold text-slate-900 truncate">
                  {user.name}
                </div>
                <div className="text-xs text-slate-500 truncate">{user.email}</div>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-3 sm:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 rounded-md"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline">Workspace</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">
                {TAB_LABELS[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">{renderHeaderAction()}</div>
        </header>

        <main className="flex-1 p-3.5 sm:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto space-y-4 sm:space-y-6">
          {/* Summary Metric Strip */}
          <section
            aria-label="Clinical database summary"
            className="bg-white border border-slate-200 rounded-xl grid grid-cols-3 divide-x divide-slate-200"
          >
            <div className="p-3 sm:p-5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4 min-w-0">
              <div className="min-w-0">
                <div className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
                  Patients
                </div>
                <div className="mt-0.5 sm:mt-1 text-lg sm:text-2xl font-bold text-slate-900 tabular-nums">
                  {patients.length}
                </div>
              </div>
              <span className="hidden sm:inline text-xs font-mono text-slate-500">
                /api/patients/
              </span>
            </div>

            <div className="p-3 sm:p-5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4 min-w-0">
              <div className="min-w-0">
                <div className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
                  Doctors
                </div>
                <div className="mt-0.5 sm:mt-1 text-lg sm:text-2xl font-bold text-slate-900 tabular-nums">
                  {doctors.length}
                </div>
              </div>
              <span className="hidden sm:inline text-xs font-mono text-slate-500">
                /api/doctors/
              </span>
            </div>

            <div className="p-3 sm:p-5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4 min-w-0">
              <div className="min-w-0">
                <div className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
                  Mappings
                </div>
                <div className="mt-0.5 sm:mt-1 text-lg sm:text-2xl font-bold text-slate-900 tabular-nums">
                  {mappings.length}
                </div>
              </div>
              <span className="hidden sm:inline text-xs font-mono text-slate-500">
                /api/mappings/
              </span>
            </div>
          </section>

          {dataError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
            >
              {dataError}
            </div>
          )}

          {activeTab === 'patients' && (
            <PatientsView
              token={accessToken}
              patients={patients}
              loading={dataLoading}
              onRefresh={refreshAllData}
              isCreateOpen={patientCreateOpen}
              onOpenCreate={() => setPatientCreateOpen(true)}
              onCloseCreate={() => setPatientCreateOpen(false)}
            />
          )}

          {activeTab === 'doctors' && (
            <DoctorsView
              token={accessToken}
              doctors={doctors}
              loading={dataLoading}
              onRefresh={refreshAllData}
              isCreateOpen={doctorCreateOpen}
              onOpenCreate={() => setDoctorCreateOpen(true)}
              onCloseCreate={() => setDoctorCreateOpen(false)}
            />
          )}

          {activeTab === 'mappings' && (
            <MappingsView
              token={accessToken}
              patients={patients}
              doctors={doctors}
              mappings={mappings}
              loading={dataLoading}
              onRefresh={refreshAllData}
            />
          )}

          {activeTab === 'api-client' && (
            <ApiExplorerView token={accessToken} onDataChanged={refreshAllData} />
          )}

          {activeTab === 'django-source' && <DjangoSourceView />}

          {activeTab === 'profile' && (
            <ProfileView
              user={user}
              token={accessToken}
              patientCount={patients.length}
              doctorCount={doctors.length}
              mappingCount={mappings.length}
              onUserUpdated={setUser}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Quick mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xs border-t border-slate-200 grid grid-cols-4 pb-[env(safe-area-inset-bottom)]"
      >
        {(
          [
            { id: 'patients', label: 'Patients', icon: Users },
            { id: 'doctors', label: 'Doctors', icon: Stethoscope },
            { id: 'mappings', label: 'Mappings', icon: Link2 },
            { id: 'profile', label: 'Profile', icon: User },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                active ? 'text-teal-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
