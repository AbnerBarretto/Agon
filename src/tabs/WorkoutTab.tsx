import React, { useState } from 'react';
import type { Routine, RoutineDay, WorkoutSession, UserProfile } from '../types';
import { AgonStorageService } from '../services/storage';
import { ActiveWorkoutView } from '../components/ActiveWorkoutView';
import { 
  Play, 
  Plus, 
  Dumbbell,
  Flame,
  ArrowRight
} from 'lucide-react';
import { CardioIcon } from '../components/CardioIcon';

const MuscleFlexIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 16a4 4 0 0 1 4-4h3a3 3 0 0 1 3 3v1a3 3 0 0 1-3 3h-3a4 4 0 0 1-4-4z" />
    <path d="M12 8a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3v1a3 3 0 0 1-3 3h-2" />
  </svg>
);

interface WorkoutTabProps {
  currentUser: UserProfile;
  onWorkoutCompleted: () => void;
  onNavigateToRoutines: () => void;
}

export const WorkoutTab: React.FC<WorkoutTabProps> = ({ 
  currentUser, 
  onWorkoutCompleted, 
  onNavigateToRoutines 
}) => {
  const activeRoutine: Routine | undefined = AgonStorageService.getActiveRoutine();
  const sessions = AgonStorageService.getWorkoutSessions();
  const volumeMetrics = AgonStorageService.getVolumeMetrics();
  const streakStatus = AgonStorageService.getStreakStatus();

  // Calcular treinos da semana e tempo da semana
  const now = new Date();
  const startOfWeek = new Date(now);
  const day = startOfWeek.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  startOfWeek.setDate(startOfWeek.getDate() + diff);
  startOfWeek.setHours(0, 0, 0, 0);

  const weekSessions = sessions.filter(s => new Date(s.date + 'T12:00:00') >= startOfWeek);
  const weeklyWorkoutsCount = weekSessions.length;
  const weeklyTotalSeconds = weekSessions.reduce((sum, s) => sum + s.durationSeconds, 0);
  
  const weeklyHours = Math.floor(weeklyTotalSeconds / 3600);
  const weeklyMins = Math.floor((weeklyTotalSeconds % 3600) / 60);
  const formattedWeeklyTime = weeklyHours > 0 
    ? `${weeklyHours}h ${weeklyMins}m`
    : `${weeklyMins || (weeklyWorkoutsCount > 0 ? 45 : 0)}m`;

  const weeklyCargas = volumeMetrics.weeklyVolumeKg > 0 
    ? `${volumeMetrics.weeklyVolumeKg.toLocaleString('pt-BR')}kg`
    : '0kg';

  // Treino ativo
  const [activeDay, setActiveDay] = useState<RoutineDay | null>(null);

  if (activeDay && activeRoutine) {
    return (
      <ActiveWorkoutView
        routineDay={activeDay}
        routineName={activeRoutine.name}
        onFinish={(_session: WorkoutSession) => {
          setActiveDay(null);
          onWorkoutCompleted();
        }}
        onCancel={() => setActiveDay(null)}
      />
    );
  }

  // Lista de dias da rotina ativa
  const routineDays = activeRoutine?.days || [];

  return (
    <div className="workout-tab-container">
      {/* 1. SEÇÃO DE SAUDAÇÃO E RESUMO DA SEMANA */}
      <section className="weekly-summary-section">
        <div className="greeting-header">
          <h1 className="greeting-title">
            Olá, {currentUser.name.split(' ')[0]}! 🔥
          </h1>
          <p className="greeting-subtitle">
            Seu desempenho e consistência nesta semana:
          </p>
        </div>

        <div className="weekly-stats-grid">
          {/* Treinos */}
          <div className="weekly-stat-col">
            <span className="weekly-stat-label">Treinos</span>
            <span className="weekly-stat-value">{weeklyWorkoutsCount} <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 400 }}>/ 5 meta</span></span>
          </div>

          {/* Tempo */}
          <div className="weekly-stat-col">
            <span className="weekly-stat-label">Tempo</span>
            <span className="weekly-stat-value">{formattedWeeklyTime}</span>
          </div>

          {/* Cargas */}
          <div className="weekly-stat-col">
            <span className="weekly-stat-label">Cargas</span>
            <span className="weekly-stat-value">{weeklyCargas}</span>
          </div>

          {/* Ofensiva (Visível em telas médias e desktop) */}
          <div className="weekly-stat-col desktop-stat-col">
            <span className="weekly-stat-label">Ofensiva</span>
            <span className="weekly-stat-value" style={{ color: 'var(--accent-lime)' }}>{streakStatus.currentStreakDays} dias</span>
          </div>
        </div>
      </section>

      {/* 2. LAYOUT DASHBOARD: Meus Treinos + Widgets no Desktop */}
      <div className="workout-dashboard-split">
        {/* Coluna Principal: MEUS TREINOS */}
        <section className="workout-main-column">
          <div className="workouts-section-header">
            <h3 className="workouts-section-title">
              MEUS TREINOS ({routineDays.length})
            </h3>
            <button 
              onClick={onNavigateToRoutines}
              className="desktop-only-btn-link"
            >
              <span>Gerenciar Rotinas</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="workout-cards-list">
            {routineDays.map((day, idx) => {
              const exerciseCount = day.exercises.length;
              const cardioCount = day.cardios?.length || 0;
              const cardioMins = day.cardios?.reduce((acc, c) => acc + (c.durationMinutes || 15), 0) || 0;
              const estimatedMins = 45 + (exerciseCount * 3) + cardioMins;
              
              const cleanTitle = day.name
                .replace(/^Treino\s+[A-Za-z0-9]+\s*[-:]\s*/i, '')
                .trim() || day.name;
              
              const daysNames = ['Seg', 'Qua', 'Sex', 'Sáb', 'Ter', 'Qui', 'Dom'];
              const createdDay = daysNames[idx % 7];

              return (
                <div 
                  key={day.id || idx} 
                  onClick={() => setActiveDay(day)}
                  className="workout-item-card"
                >
                  <div className="workout-card-left">
                    <h4 className="workout-card-title">
                      {idx + 1}. {cleanTitle}
                    </h4>
                    <span className="workout-card-subtitle">
                      {createdDay} • ~{estimatedMins} min • {exerciseCount} Exercícios
                      {cardioCount > 0 && ` • ${cardioCount} Cardio`}
                    </span>

                    {/* Ícones de Músculos e Cardio */}
                    <div className="workout-card-icons">
                      <Dumbbell size={16} color="#7E8594" strokeWidth={2} />
                      <MuscleFlexIcon size={16} />
                      {cardioCount > 0 && (
                        <CardioIcon type={day.cardios?.[0]?.cardioId} name={day.cardios?.[0]?.name} size={16} color="var(--accent-green)" />
                      )}
                    </div>
                  </div>

                  {/* Botão Circular Play */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveDay(day);
                    }}
                    className="btn-play-circle"
                    title="Iniciar este treino agora"
                  >
                    <Play size={15} fill="#B0B8C8" color="#B0B8C8" style={{ marginLeft: '2px' }} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Botão Criar Rotina (Visível apenas em Mobile no final da lista) */}
          <div className="mobile-only-action">
            <button
              onClick={onNavigateToRoutines}
              className="btn-outline-create"
            >
              <Plus size={18} />
              Criar Nova Rotina
            </button>
          </div>
        </section>

        {/* Coluna Lateral de Widgets (Desktop: Lateral Direita / Mobile: Topo/Botão) */}
        <aside className="workout-widgets-column">
          {/* Card Ações Rápidas */}
          <div className="workout-quick-card">
            <h4 className="widget-card-title">Ações Rápidas</h4>
            
            <button 
              onClick={() => {
                if (routineDays.length > 0) {
                  setActiveDay(routineDays[0]);
                } else {
                  onNavigateToRoutines();
                }
              }}
              className="btn-quick-workout"
            >
              <Plus size={18} strokeWidth={2.5} />
              TREINO RÁPIDO
            </button>

            <button
              onClick={onNavigateToRoutines}
              className="btn-outline-create desktop-only-btn"
            >
              <Plus size={16} />
              Criar Nova Rotina
            </button>
          </div>

          {/* Card Gamificação & Foco (Desktop) */}
          <div className="workout-streak-card desktop-only-widget">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#232733', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Flame size={22} color="var(--accent-lime)" />
              </div>
              <div>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.5px' }}>
                  Foco & Consistência
                </span>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 800, color: '#FFFFFF' }}>
                  {streakStatus.currentStreakDays} {streakStatus.currentStreakDays === 1 ? 'dia ativo' : 'dias ativos'}
                </div>
              </div>
            </div>

            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5, background: 'rgba(255,255,255,0.03)', padding: '10px 12px', borderRadius: '8px' }}>
              💡 <strong>Dica Elite:</strong> O registro contínuo de cargas ativa os cálculos de hipertrofia e fadiga no Mapa 2D.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

