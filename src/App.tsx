import { useState, useEffect, useRef } from 'react';
import { AgonStorageService, type ThemeMode } from './services/storage';
import type { UserProfile } from './types';
import { AuthModal } from './components/AuthModal';
import { DownloadPage } from './components/DownloadPage';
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
  TrendingUp, 
  Sun, 
  Moon,
  User,
  LogOut
} from 'lucide-react';

const checkIsInstallRoute = (): boolean => {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return (
    params.get('install') === '1' ||
    path.startsWith('/install') ||
    path.startsWith('/download')
  );
};

export function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    AgonStorageService.initializeDefaults();
    return AgonStorageService.getCurrentUser();
  });

  const [theme, setTheme] = useState<ThemeMode>(() => AgonStorageService.getTheme());
  const [isDownloadRoute, setIsDownloadRoute] = useState<boolean>(checkIsInstallRoute);
  const [activeTab, setActiveTab] = useState<'treino' | 'rotinas' | 'mapa' | 'progresso'>('treino');
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [, setRefreshKey] = useState<number>(0);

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

  const triggerRefresh = () => {
    const updatedUser = AgonStorageService.getCurrentUser();
    if (updatedUser) setCurrentUser(updatedUser);
    setRefreshKey(prev => prev + 1);
  };

  useEffect(() => {
    AgonStorageService.initializeDefaults();
    void AgonStorageService.hydrateFromDatabase(() => {
      setTheme(AgonStorageService.getTheme());
      triggerRefresh();
    });
  }, []);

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
    const handlePopState = () => {
      setIsDownloadRoute(checkIsInstallRoute());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleOpenAppFromDownload = () => {
    window.history.pushState({}, '', '/');
    setIsDownloadRoute(false);
  };

  if (isDownloadRoute) {
    return (
      <div className="agon-app-shell">
        <DownloadPage onOpenApp={handleOpenAppFromDownload} />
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
      {/* Topbar Limpa & Nativa (Sem relógio falso ou bordas desnecessárias) */}
      <header className="agon-topbar">
        <div className="agon-brand" onClick={() => setActiveTab('treino')} style={{ cursor: 'pointer' }}>
          <img
            src={theme === 'dark' ? logoDark : logoLight}
            alt="Agon"
            style={{ width: '32px', height: '32px', borderRadius: '8px', objectFit: 'cover' }}
          />
          <span className="agon-brand-title">Agon</span>
        </div>

        <div className="agon-topbar-actions">
          <button
            className="icon-btn"
            onClick={handleToggleTheme}
            title={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
            aria-label="Alternar tema"
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          <div ref={profileMenuRef} style={{ position: 'relative' }}>
            <button
              className="icon-btn"
              onClick={() => setIsProfileMenuOpen(prev => !prev)}
              title="Meu perfil"
              aria-label="Abrir menu do perfil"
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
                  width: '180px',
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
                    setActiveTab('progresso');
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
                  <span>Meu perfil</span>
                </button>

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
                  <span>Sair</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Conteúdo Principal Fluido */}
      <main className="app-content">
        {activeTab === 'treino' && (
          <WorkoutTab 
            currentUser={currentUser}
            onWorkoutCompleted={triggerRefresh}
            onNavigateToRoutines={() => setActiveTab('rotinas')}
          />
        )}

        {activeTab === 'rotinas' && (
          <RoutinesTab 
            onRoutineUpdated={triggerRefresh}
            onStartRoutineDay={() => {
              triggerRefresh();
              setActiveTab('treino');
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

      {/* Navegação Inferior de 4 Abas Claras */}
      <nav className="agon-bottom-nav" aria-label="Navegação principal">
        <div className="agon-bottom-nav-inner">
          <button
            onClick={() => setActiveTab('treino')}
            className={`bottom-nav-item ${activeTab === 'treino' ? 'active' : ''}`}
          >
            <Dumbbell size={21} />
            <span>Hoje</span>
          </button>

          <button
            onClick={() => setActiveTab('rotinas')}
            className={`bottom-nav-item ${activeTab === 'rotinas' ? 'active' : ''}`}
          >
            <Layers size={21} />
            <span>Rotinas</span>
          </button>

          <button
            onClick={() => setActiveTab('mapa')}
            className={`bottom-nav-item ${activeTab === 'mapa' ? 'active' : ''}`}
          >
            <Activity size={21} />
            <span>Corpo</span>
          </button>

          <button
            onClick={() => setActiveTab('progresso')}
            className={`bottom-nav-item ${activeTab === 'progresso' ? 'active' : ''}`}
          >
            <TrendingUp size={21} />
            <span>Evolução</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

export default App;
