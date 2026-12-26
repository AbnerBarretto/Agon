import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { AgonStorageService, type ThemeMode } from './services/storage';
import { getAppWorkspaceMode, setAppWorkspaceMode } from './infra/coachRepo';
import type { AppWorkspaceMode } from './services/coachEngine';
import {
  acceptCoachInviteInCloud,
  extractCoachInviteSlug,
  getPendingCoachInvite,
  savePendingCoachInvite
} from './services/coachCloudSync';
import type { UserProfile } from './types';
import { AuthModal } from './components/AuthModal';
import { AgonConfirmModal, type AgonModalState } from './components/AgonConfirmModal';
import {
  hideNativeSplash,
  isNativePlatform,
  isStandalonePwa,
  registerAndroidBackHandler,
  syncNativeStatusBar
} from './utils/nativeBridge';
import { type AppTab } from './utils/routing';
import { agonHistory, useHistoryLayer, type NavigationSnapshot } from './utils/historyStack';
import { I18nProvider, useI18n } from './i18n';
import {
  consumePendingSharedImport,
  processSharedImportPayload,
  type SharedImportPayload
} from './utils/sharedImport';
import logoLight from './assets/logo-light.png';
import logoDark from './assets/logo-dark.png';
import { WorkoutTab } from './tabs/WorkoutTab';
import {
  Dumbbell,
  Layers,
  Sun,
  Moon,
  User,
  Users,
  Settings,
  WifiOff
} from 'lucide-react';

const DownloadPage = lazy(() =>
  import('./components/DownloadPage').then((m) => ({ default: m.DownloadPage }))
);
const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsOfUsePage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.TermsOfUsePage }))
);
const DeleteAccountPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.DeleteAccountPage }))
);
const RoutinesTab = lazy(() =>
  import('./tabs/RoutinesTab').then((m) => ({ default: m.RoutinesTab }))
);
const ProgressTab = lazy(() =>
  import('./tabs/ProgressTab').then((m) => ({ default: m.ProgressTab }))
);
const CoachWorkspace = lazy(() =>
  import('./features/coach/CoachWorkspace').then((m) => ({ default: m.CoachWorkspace }))
);

const getHistoryEnvOptions = () => ({
  isNative: isNativePlatform(),
  isStandalone: isStandalonePwa()
});

export function App() {
  return (
    <I18nProvider>
      <AppShell />
    </I18nProvider>
  );
}

function AppShell() {
  const { lang, t } = useI18n();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    AgonStorageService.initializeDefaults();
    return AgonStorageService.getCurrentUser();
  });

  const [theme, setTheme] = useState<ThemeMode>(() => AgonStorageService.getTheme());
  const [workspaceMode, setWorkspaceMode] = useState<AppWorkspaceMode>(() => getAppWorkspaceMode());
  const [navState, setNavState] = useState<NavigationSnapshot>(() =>
    agonHistory.initialize(getHistoryEnvOptions())
  );
  const route = navState.route;
  const activeTab = navState.tab;
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );
  const [refreshKey, setRefreshKey] = useState<number>(0);
  const [sharedImportModal, setSharedImportModal] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  useHistoryLayer(activeTab === 'progresso' && isSettingsOpen, () => setIsSettingsOpen(false), 'profile-settings');

  const navigate = useCallback((path: string) => {
    const next = agonHistory.navigate(path, getHistoryEnvOptions());
    setNavState(next);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, []);

  const selectTab = useCallback((tab: AppTab) => {
    setIsSettingsOpen(false);
    const next = agonHistory.navigateTab(tab, getHistoryEnvOptions());
    setNavState(next);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, []);

  const handleSwitchWorkspaceMode = useCallback((nextMode: AppWorkspaceMode) => {
    setAppWorkspaceMode(nextMode);
    setWorkspaceMode(nextMode);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, []);

  useEffect(() => {
    void hideNativeSplash();
    if (typeof window !== 'undefined') {
      const slug = extractCoachInviteSlug(window.location.search);
      if (slug) {
        savePendingCoachInvite(slug);
      }
    }
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    const pendingSlug = getPendingCoachInvite();
    if (!pendingSlug) return;

    setSharedImportModal({
      isOpen: true,
      type: 'info',
      title: 'Convite de Personal Trainer',
      message: `Você recebeu um convite do personal "${pendingSlug}" para acompanhar seus treinos no NoxarFit. Deseja vincular sua conta agora?`,
      confirmText: 'Aceitar convite',
      cancelText: 'Agora não',
      onConfirm: () => {
        savePendingCoachInvite(null);
        void acceptCoachInviteInCloud(pendingSlug);
      }
    });
  }, [currentUser]);

  useEffect(() => {
    void syncNativeStatusBar(
      route === 'landing' || route === 'privacy' || route === 'terms' || route === 'delete-account'
        ? 'dark'
        : theme
    );
  }, [theme, route]);

  useEffect(() => {
    const onOnline = () => {
      setIsOffline(false);
      void AgonStorageService.flushPendingSyncQueue();
    };
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    let cleanup = () => {};
    void registerAndroidBackHandler(({ canGoBack }) =>
      agonHistory.handleHardwareBack(canGoBack)
    ).then((fn) => {
      cleanup = fn;
    });
    return () => cleanup();
  }, []);

  const triggerRefresh = useCallback(() => {
    const updatedUser = AgonStorageService.getCurrentUser();
    setCurrentUser(updatedUser);
    setRefreshKey(prev => prev + 1);
  }, []);

  useEffect(() => {
    AgonStorageService.initializeDefaults();
    void AgonStorageService.hydrateFromDatabase(() => {
      setTheme(AgonStorageService.getTheme());
      triggerRefresh();
    });
  }, [triggerRefresh]);

  useEffect(() => {
    if (!currentUser) return;
    void AgonStorageService.syncStreakNotifications({ lang });
  }, [currentUser, lang, refreshKey]);

  useEffect(() => {
    const handlePayload = (payload: SharedImportPayload) => {
      const outcome = processSharedImportPayload(payload);
      triggerRefresh();
      const next = agonHistory.navigateTab('progresso', {
        ...getHistoryEnvOptions(),
        replace: true
      });
      setNavState(next);
      setSharedImportModal({
        isOpen: true,
        type: outcome.ok ? 'success' : 'danger',
        title: outcome.title,
        message: outcome.message,
        confirmText: 'Continuar'
      });
    };

    void consumePendingSharedImport().then((pending) => {
      if (pending) handlePayload(pending);
    });

    const onSharedImport = (event: Event) => {
      const detail = (event as CustomEvent<SharedImportPayload>).detail;
      if (detail) handlePayload(detail);
    };

    window.addEventListener('agon:shared-import', onSharedImport);
    return () => window.removeEventListener('agon:shared-import', onSharedImport);
  }, [triggerRefresh]);

  const handleToggleTheme = () => {
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
    AgonStorageService.setTheme(next);
    setTheme(next);
  };

  const handleLogout = () => {
    AgonStorageService.logoutUser();
    setCurrentUser(null);
  };

  useEffect(() => {
    return agonHistory.subscribe((next) => {
      setNavState(next);
    });
  }, []);

  const handleOpenApp = () => navigate('/app');

  if (route === 'privacy') {
    return (
      <Suspense fallback={null}>
        <PrivacyPolicyPage onNavigate={navigate} onOpenApp={handleOpenApp} />
      </Suspense>
    );
  }

  if (route === 'terms') {
    return (
      <Suspense fallback={null}>
        <TermsOfUsePage onNavigate={navigate} onOpenApp={handleOpenApp} />
      </Suspense>
    );
  }

  if (route === 'delete-account') {
    return (
      <Suspense fallback={null}>
        <DeleteAccountPage onNavigate={navigate} onOpenApp={handleOpenApp} />
      </Suspense>
    );
  }

  if (route === 'landing') {
    return (
      <Suspense fallback={null}>
        <LandingPage
          isLoggedIn={Boolean(currentUser)}
          onOpenApp={handleOpenApp}
          onNavigate={navigate}
        />
      </Suspense>
    );
  }

  if (route === 'download') {
    return (
      <div className="agon-app-shell">
        <Suspense fallback={null}>
          <DownloadPage onOpenApp={handleOpenApp} />
        </Suspense>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="agon-app-shell">
        <AuthModal onSuccess={(user) => setCurrentUser(user)} onNavigate={navigate} />
      </div>
    );
  }

  if (workspaceMode === 'coach') {
    return (
      <Suspense fallback={null}>
        <CoachWorkspace
          currentUser={currentUser}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onSwitchToStudentMode={() => handleSwitchWorkspaceMode('student')}
        />
      </Suspense>
    );
  }

  return (
    <div className="agon-app-shell">
      <header className="agon-topbar">
        <div className="agon-brand" onClick={() => selectTab('treino')} style={{ cursor: 'pointer' }}>
          <img
            src={theme === 'dark' ? logoDark : logoLight}
            alt="NoxarFit"
            style={{ width: '32px', height: '32px', borderRadius: '8px', objectFit: 'contain' }}
          />
          <span className="agon-brand-title">NoxarFit</span>
        </div>

        <div className="agon-topbar-actions">
          <button
            type="button"
            className="coach-mode-switch-btn"
            onClick={() => handleSwitchWorkspaceMode('coach')}
            title="Alternar para Modo Personal"
            aria-label="Alternar para Modo Personal"
          >
            <Users size={14} />
            <span>Personal</span>
          </button>

          {isOffline && (
            <span
              title={t('common.topbar.offlineTitle')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '4px 9px',
                borderRadius: '999px',
                backgroundColor: 'rgba(245, 158, 11, 0.14)',
                color: '#d97706'
              }}
            >
              <WifiOff size={13} />
              <span>{t('common.topbar.offlineBadge')}</span>
            </span>
          )}

          {!isStandalonePwa() && (
            <button
              className="icon-btn"
              onClick={handleToggleTheme}
              title={theme === 'light' ? t('common.topbar.enableDark') : t('common.topbar.enableLight')}
              aria-label={t('common.topbar.toggleTheme')}
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          )}

          {activeTab === 'progresso' ? (
            <button
              className="icon-btn"
              onClick={() => setIsSettingsOpen(true)}
              title={t('common.topbar.settings')}
              aria-label={t('common.topbar.settings')}
              aria-expanded={isSettingsOpen}
            >
              <Settings size={18} />
            </button>
          ) : (
            <button
              className="icon-btn"
              onClick={() => selectTab('progresso')}
              title={t('common.topbar.myProfile')}
              aria-label={t('common.topbar.myProfile')}
            >
              <User size={18} />
            </button>
          )}
        </div>
      </header>

      <main className="app-content">
        <Suspense fallback={null}>
          {activeTab === 'treino' && (
            <WorkoutTab
              currentUser={currentUser}
              onWorkoutCompleted={triggerRefresh}
              onNavigateToRoutines={() => selectTab('rotinas')}
            />
          )}

          {activeTab === 'rotinas' && (
            <RoutinesTab
              onRoutineUpdated={triggerRefresh}
              onStartRoutineDay={() => {
                triggerRefresh();
                selectTab('treino');
              }}
            />
          )}

          {(activeTab === 'progresso' || activeTab === 'mapa') && (
            <ProgressTab
              currentUser={currentUser}
              onLogout={handleLogout}
              onDataChanged={triggerRefresh}
              theme={theme}
              onChangeTheme={(next) => {
                AgonStorageService.setTheme(next);
                setTheme(next);
              }}
              isSettingsOpen={isSettingsOpen}
              onCloseSettings={() => setIsSettingsOpen(false)}
              onOpenPrivacyPolicy={() => {
                setIsSettingsOpen(false);
                navigate('/privacidade');
              }}
              onOpenDownload={!isNativePlatform() && !isStandalonePwa() ? () => {
                setIsSettingsOpen(false);
                navigate('/download');
              } : undefined}
            />
          )}
        </Suspense>
      </main>

      <nav className="agon-bottom-nav" aria-label={t('common.nav.ariaLabel')}>
        <div className="agon-bottom-nav-inner">
          <button
            onClick={() => selectTab('treino')}
            className={`bottom-nav-item ${activeTab === 'treino' ? 'active' : ''}`}
          >
            <Dumbbell size={21} />
            <span>{t('common.nav.today')}</span>
          </button>

          <button
            onClick={() => selectTab('rotinas')}
            className={`bottom-nav-item ${activeTab === 'rotinas' ? 'active' : ''}`}
          >
            <Layers size={21} />
            <span>{t('common.nav.routines')}</span>
          </button>
        </div>
      </nav>

      <AgonConfirmModal
        modal={sharedImportModal}
        onClose={() => setSharedImportModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}

export default App;
