import { useState, useEffect } from 'react';
import { AgonStorageService } from './services/storage';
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
  Wifi, 
  Battery 
} from 'lucide-react';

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
    AgonStorageService.logoutUser();
    setCurrentUser(null);
  };

  // Se não estiver logado, exibe modal de autenticação obrigatório
  if (!currentUser) {
    return (
      <div className="mobile-app-container">
        <AuthModal onSuccess={(user) => setCurrentUser(user)} />
      </div>
    );
  }

  return (
    <div className="mobile-app-container">
      {/* 1. Barra de Status do Smartphone (iOS / Dynamic Island Mockup como no Anexo 1) */}
      <div className="phone-status-bar">
        <span>10:09 AM</span>
        <div className="dynamic-island" />
        <div className="phone-status-icons">
          <Wifi size={14} />
          <div style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '0.72rem' }}>
            <Battery size={16} />
            <span>69</span>
          </div>
        </div>
      </div>

      {/* 2. Topbar Fixa (Idêntica ao Anexo 1: GYMTRACK -> AGON com o novo Logo do Anexo 2 e Bell) */}
      <header className="gymtrack-header">
        <div className="gymtrack-brand">
          <img 
            src="/app-icon.png" 
            alt="Agon Logo" 
            style={{ width: '28px', height: '28px', borderRadius: '7px', objectFit: 'cover' }} 
          />
          <span className="gymtrack-brand-title">AGON</span>
        </div>

        <button 
          className="gymtrack-bell" 
          title="Notificações e Avisos"
          onClick={() => setActiveTab('progresso')}
        >
          <Bell size={20} />
          <span style={{
            position: 'absolute',
            top: '5px',
            right: '5px',
            width: '6px',
            height: '6px',
            backgroundColor: '#FF334B',
            borderRadius: '50%'
          }} />
        </button>
      </header>

      {/* 3. Área Principal de Conteúdo */}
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

      {/* 4. Barra de Navegação Inferior (Idêntica ao Anexo 1) */}
      <nav className="gymtrack-bottom-nav">
        {/* Aba 1: Treino (Azul Ativo no Anexo 1) */}
        <button
          onClick={() => setActiveTab('treino')}
          className={`bottom-nav-item ${activeTab === 'treino' ? 'active' : ''}`}
        >
          <Dumbbell size={22} />
          <span>Treino</span>
        </button>

        {/* Aba 2: Rotinas (Ícone de Relógio/Histórico do Anexo 1) */}
        <button
          onClick={() => setActiveTab('rotinas')}
          className={`bottom-nav-item ${activeTab === 'rotinas' ? 'active' : ''}`}
        >
          <Clock size={22} />
          <span>Rotinas</span>
        </button>

        {/* Aba 3: Mapa 2D */}
        <button
          onClick={() => setActiveTab('mapa')}
          className={`bottom-nav-item ${activeTab === 'mapa' ? 'active' : ''}`}
        >
          <Activity size={22} />
          <span>Mapa 2D</span>
        </button>

        {/* Aba 4: Progresso (Gráfico de Linha do Anexo 1) */}
        <button
          onClick={() => setActiveTab('progresso')}
          className={`bottom-nav-item ${activeTab === 'progresso' ? 'active' : ''}`}
        >
          <TrendingUp size={22} />
          <span>Progresso</span>
        </button>
      </nav>

      {/* Linha Indicadora do iOS (Anexo 1) */}
      <div style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: '440px', zIndex: 55, pointerEvents: 'none', background: '#0B0C10' }}>
        <div className="ios-home-indicator" />
      </div>
    </div>
  );
}

export default App;
