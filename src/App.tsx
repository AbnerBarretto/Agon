import { useState, useEffect, useRef, useCallback } from 'react';
import { AgonStorageService, type ThemeMode } from './services/storage';
import type { UserProfile } from './types';
import { AuthModal } from './components/AuthModal';
import { AgonConfirmModal, type AgonModalState } from './components/AgonConfirmModal';
import { DownloadPage } from './components/DownloadPage';
import { LandingPage } from './pages/LandingPage';
import { PrivacyPolicyPage, DeleteAccountPage } from './pages/LegalPages';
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
import { RoutinesTab } from './tabs/RoutinesTab';
import { MuscleMapTab } from './tabs/MuscleMapTab';
import { ProgressTab } from './tabs/ProgressTab';
import {
  Dumbbell,
  Layers,
  Activity,
  Sun,
  Moon,
  User,
  LogOut,
  WifiOff
} from 'lucide-react';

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
  const { lang, setLang, t } = useI18n();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    AgonStorageService.initializeDefaults();
    return AgonStorageService.getCurrentUser();
  });

  const [theme, setTheme] = useState<ThemeMode>(() => AgonStorageService.getTheme());
  const [navState, setNavState] = useState<NavigationSnapshot>(() =>
    agonHistory.initialize(getHistoryEnvOptions())
  );
  const route = navState.route;
  const activeTab = navState.tab;
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [, setRefreshKey] = useState<number>(0);
  const [sharedImportModal, setSharedImportModal] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  useHistoryLayer(isProfileMenuOpen, () => setIsProfileMenuOpen(false), 'profile-menu');

  const navigate = useCallback((path: string) => {
    const next = agonHistory.navigate(path, getHistoryEnvOptions());
    setNavState(next);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, []);

  const selectTab = useCallback((tab: AppTab) => {
    const next = agonHistory.navigateTab(tab, getHistoryEnvOptions());
    setNavState(next);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, []);

  useEffect(() => {
    void hideNativeSplash();
  }, []);

  useEffect(() => {
    void syncNativeStatusBar(route === 'landing' || route === 'privacy' || route === 'delete-account' ? 'dark' : theme);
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

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    if (isProfileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isProfileMenuOpen]);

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
    return <PrivacyPolicyPage onNavigate={navigate} onOpenApp={handleOpenApp} />;
  }

  if (route === 'delete-account') {
    return <DeleteAccountPage onNavigate={navigate} onOpenApp={handleOpenApp} />;
  }

  if (route === 'landing') {
    return (
      <LandingPage
        isLoggedIn={Boolean(currentUser)}
        onOpenApp={handleOpenApp}
        onNavigate={navigate}
      />
    );
  }

  if (route === 'download') {
    return (
      <div className="agon-app-shell">
        <DownloadPage onOpenApp={handleOpenApp} />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="agon-app-shell">
        <AuthModal onSuccess={(user) => setCurrentUser(user)} />
      </div>
    );
  }

  return (
    <div className="agon-app-shell">
      <header className="agon-topbar">
        <div className="agon-brand" onClick={() => selectTab('treino')} style={{ cursor: 'pointer' }}>
          <img
            src={theme === 'dark' ? logoDark : logoLight}
            alt="Agon"
            style={{ width: '32px', height: '32px', borderRadius: '8px', objectFit: 'cover' }}
          />
          <span className="agon-brand-title">Agon</span>
        </div>

        <div className="agon-topbar-actions">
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

          <div ref={profileMenuRef} style={{ position: 'relative' }}>
            <button
              className="icon-btn"
              onClick={() => setIsProfileMenuOpen(prev => !prev)}
              title={t('common.topbar.myProfile')}
              aria-label={t('common.topbar.openProfileMenu')}
              aria-expanded={isProfileMenuOpen}
            >
              <User size={18} />
            </button>

            {isProfileMenuOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  width: '192px',
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--divider)',
                  borderRadius: '14px',
                  padding: '8px',
                  boxShadow: 'var(--shadow-floating)',
                  zIndex: 100,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    selectTab('progresso');
                  }}
                  className="btn-secondary"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    fontSize: '0.86rem',
                    borderRadius: '10px'
                  }}
                >
                  <User size={15} />
                  <span>{t('common.topbar.myProfile')}</span>
                </button>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '4px',
                    padding: '2px',
                    backgroundColor: 'var(--bg-surface)',
                    borderRadius: '10px'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setLang('pt-BR')}
                    className={`segmented-item ${lang === 'pt-BR' ? 'active' : ''}`}
                    style={{ fontSize: '0.76rem', padding: '6px 4px', borderRadius: '8px' }}
                  >
                    PT-BR
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('en-US')}
                    className={`segmented-item ${lang === 'en-US' ? 'active' : ''}`}
                    style={{ fontSize: '0.76rem', padding: '6px 4px', borderRadius: '8px' }}
                  >
                    EN-US
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    handleLogout();
                  }}
                  style={{
                    width: '100%',
                    backgroundColor: 'var(--accent-crimson)',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    fontFamily: 'var(--font-display)',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    cursor: 'pointer'
                  }}
                >
                  <LogOut size={15} />
                  <span>{t('common.topbar.signOut')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="app-content">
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

        {activeTab === 'mapa' && (
          <MuscleMapTab onDataChanged={triggerRefresh} />
        )}

        {activeTab === 'progresso' && (
          <ProgressTab
            currentUser={currentUser}
            onLogout={handleLogout}
            onDataChanged={triggerRefresh}
          />
        )}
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

          <button
            onClick={() => selectTab('mapa')}
            className={`bottom-nav-item ${activeTab === 'mapa' ? 'active' : ''}`}
          >
            <Activity size={21} />
            <span>{t('common.nav.body')}</span>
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
