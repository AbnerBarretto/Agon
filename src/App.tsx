import { useState, useEffect } from 'react';
import { AgonStorageService } from './services/storage';
import { SupabaseSyncService } from './services/supabaseSyncService';
import type { UserProfile } from './types';
import { AuthModal } from './components/AuthModal';
import { WorkoutTab } from './tabs/WorkoutTab';
import { RoutinesTab } from './tabs/RoutinesTab';
import { MuscleMapTab } from './tabs/MuscleMapTab';
import { ProgressTab } from './tabs/ProgressTab';
import { 
  Dumbbell, 
  Clock, 
  Activity, 
  TrendingUp, 
  Bell,
  Plus,
  LogOut
} from 'lucide-react';

import { PwaInstallBanner } from './components/PwaInstallBanner';

const TAB_TITLES: Record<string, { title: string; subtitle: string }> = {
  treino: {
    title: 'Painel de Treino',
    subtitle: 'Acompanhe seu desempenho semanal e execute suas sessões'
  },
  rotinas: {
    title: 'Biblioteca de Rotinas',
    subtitle: 'Gerencie suas fichas, exercícios e divisões de treino'
  },
  mapa: {
    title: 'Anatomia e Carga 2D',
    subtitle: 'Visualização anatômica de volume muscular e fadiga acumulada'
  },
  progresso: {
    title: 'Estatísticas e Evolução',
    subtitle: 'Histórico de cargas, recordes, peso corporal e gamificação'
  }
};

export function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    AgonStorageService.initializeDefaults();
    return AgonStorageService.getCurrentUser();
  });

  const [activeTab, setActiveTab] = useState<'treino' | 'rotinas' | 'mapa' | 'progresso'>('treino');
  const [, setRefreshKey] = useState<number>(0);

  // Inicializar defaults
  useEffect(() => {
    AgonStorageService.initializeDefaults();
  }, []);

  const triggerRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  const handleLogout = () => {
    SupabaseSyncService.logoutUser();
    setCurrentUser(null);
  };

  // Se não estiver logado, exibe modal de autenticação
  if (!currentUser) {
    return (
      <div className="agon-app-shell">
        <AuthModal onSuccess={(user) => setCurrentUser(user)} />
      </div>
    );
  }

  return (
    <div className="agon-app-shell">
      {/* 1. SIDEBAR EXCLUSIVA PARA DESKTOP (>= 1024px) */}
      <aside className="desktop-sidebar">
        <div className="sidebar-brand" onClick={() => setActiveTab('treino')} role="button" tabIndex={0}>
          <img src="/app-icon.png" alt="Agon" className="sidebar-logo" />
          <div className="sidebar-brand-text">
            <span className="sidebar-title">AGON</span>
            <span className="sidebar-badge">ELITE GYM</span>
          </div>
        </div>

        <div className="sidebar-user-card">
          <div className="sidebar-user-avatar">
            {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'A'}
          </div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">{currentUser.name}</span>
            <span className="sidebar-user-email">{currentUser.email}</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button
            onClick={() => setActiveTab('treino')}
            className={`sidebar-nav-item ${activeTab === 'treino' ? 'active' : ''}`}
          >
            <Dumbbell size={20} />
            <span>Treino</span>
          </button>

          <button
            onClick={() => setActiveTab('rotinas')}
            className={`sidebar-nav-item ${activeTab === 'rotinas' ? 'active' : ''}`}
          >
            <Clock size={20} />
            <span>Rotinas</span>
          </button>

          <button
            onClick={() => setActiveTab('mapa')}
            className={`sidebar-nav-item ${activeTab === 'mapa' ? 'active' : ''}`}
          >
            <Activity size={20} />
            <span>Mapa 2D</span>
          </button>

          <button
            onClick={() => setActiveTab('progresso')}
            className={`sidebar-nav-item ${activeTab === 'progresso' ? 'active' : ''}`}
          >
            <TrendingUp size={20} />
            <span>Progresso</span>
          </button>
        </nav>

        <div className="sidebar-quick-action">
          <button 
            onClick={() => setActiveTab('treino')} 
            className="sidebar-quick-btn"
          >
            <Plus size={18} strokeWidth={2.5} />
            <span>NOVO TREINO</span>
          </button>
        </div>

        <div className="sidebar-footer">
          <button onClick={handleLogout} className="sidebar-logout-btn" title="Desconectar">
            <LogOut size={16} />
            <span>Sair da Conta</span>
          </button>
        </div>
      </aside>

      {/* 2. ÁREA DE CONTEÚDO PRINCIPAL (DESKTOP & MOBILE) */}
      <div className="app-main-viewport">
        {/* Header Mobile e Tablet (<= 1023px) */}
        <header className="mobile-header">
          <div className="gymtrack-brand" onClick={() => setActiveTab('treino')} role="button" tabIndex={0}>
            <img src="/app-icon.png" alt="Agon Logo" style={{ width: '30px', height: '30px', borderRadius: '8px', objectFit: 'cover' }} />
            <span className="gymtrack-brand-title">AGON</span>
          </div>

          <div className="gymtrack-actions">
            <button className="gymtrack-bell" onClick={() => setActiveTab('progresso')} title="Notificações">
              <Bell size={20} />
              <span style={{
                position: 'absolute',
                top: '7px',
                right: '7px',
                width: '7px',
                height: '7px',
                backgroundColor: '#FF334B',
                borderRadius: '50%'
              }} />
            </button>
          </div>
        </header>

        {/* Topbar Desktop (>= 1024px) */}
        <header className="desktop-topbar">
          <div className="desktop-page-title">
            <h2>{TAB_TITLES[activeTab].title}</h2>
            <span>{TAB_TITLES[activeTab].subtitle}</span>
          </div>

          <div className="desktop-topbar-actions">
            <PwaInstallBanner />
            <button 
              className="gymtrack-bell" 
              title="Notificações e Avisos"
              onClick={() => setActiveTab('progresso')}
            >
              <Bell size={20} />
              <span style={{
                position: 'absolute',
                top: '7px',
                right: '7px',
                width: '7px',
                height: '7px',
                backgroundColor: '#FF334B',
                borderRadius: '50%'
              }} />
            </button>
          </div>
        </header>

        {/* Conteúdo Principal Fluid (Aproveitamento total da resolução) */}
        <main className="app-content-fluid">
          <div className="mobile-only-banner">
            <PwaInstallBanner />
          </div>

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
            <MuscleMapTab />
          )}

          {activeTab === 'progresso' && (
            <ProgressTab 
              currentUser={currentUser}
              onLogout={handleLogout}
              onDataChanged={triggerRefresh}
            />
          )}
        </main>

        {/* Mobile Bottom Navigation (<= 768px) */}
        <nav className="gymtrack-bottom-nav">
          <button
            onClick={() => setActiveTab('treino')}
            className={`bottom-nav-item ${activeTab === 'treino' ? 'active' : ''}`}
          >
            <Dumbbell size={22} />
            <span>Treino</span>
          </button>

          <button
            onClick={() => setActiveTab('rotinas')}
            className={`bottom-nav-item ${activeTab === 'rotinas' ? 'active' : ''}`}
          >
            <Clock size={22} />
            <span>Rotinas</span>
          </button>

          <button
            onClick={() => setActiveTab('mapa')}
            className={`bottom-nav-item ${activeTab === 'mapa' ? 'active' : ''}`}
          >
            <Activity size={22} />
            <span>Mapa 2D</span>
          </button>

          <button
            onClick={() => setActiveTab('progresso')}
            className={`bottom-nav-item ${activeTab === 'progresso' ? 'active' : ''}`}
          >
            <TrendingUp size={22} />
            <span>Progresso</span>
          </button>
        </nav>
      </div>
    </div>
  );
}

export default App;
