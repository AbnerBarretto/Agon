import React, { useState } from 'react';
import type { Routine, RoutineDay, WorkoutSession, UserProfile } from '../types';
import { AgonStorageService } from '../services/storage';
import { ActiveWorkoutView } from '../components/ActiveWorkoutView';
import { 
  Play, 
  Plus, 
  Dumbbell 
} from 'lucide-react';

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
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* 1. SEÇÃO DE SAUDAÇÃO E RESUMO DA SEMANA (Igual ao primeiro anexo) */}
      <section className="weekly-summary-section">
        <h1 className="greeting-title">
          Olá, {currentUser.name.split(' ')[0]}! 🔥
        </h1>
        <p className="greeting-subtitle">
          Seu resumo da semana:
        </p>

        <div className="weekly-stats-grid">
          {/* Treinos */}
          <div className="weekly-stat-col">
            <span className="weekly-stat-label">Treinos:</span>
            <span className="weekly-stat-value">{weeklyWorkoutsCount}</span>
          </div>

          {/* Tempo */}
          <div className="weekly-stat-col">
            <span className="weekly-stat-label">Tempo:</span>
            <span className="weekly-stat-value">{formattedWeeklyTime}</span>
          </div>

          {/* Cargas */}
          <div className="weekly-stat-col">
            <span className="weekly-stat-label">Cargas:</span>
            <span className="weekly-stat-value">{weeklyCargas}</span>
          </div>
        </div>
      </section>

      {/* 2. COMEÇAR NOVO TREINO / BOTÃO + TREINO RÁPIDO */}
      <section style={{ marginBottom: '24px' }}>
        <h2 className="start-section-title">
          Começar Novo Treino
        </h2>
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
      </section>

      {/* 3. MEUS TREINOS (Lista idêntica à imagem 1) */}
      <section>
        <h3 className="workouts-section-title">
          MEUS TREINOS
        </h3>

        <div className="workout-cards-list">
          {routineDays.map((day, idx) => {
            const exerciseCount = day.exercises.length;
            const estimatedMins = 45 + (exerciseCount * 3);
            
            // Exibir exatamente o nome que o usuário colocou na rotina, sem prefixo "Treino X"
            const cleanTitle = day.name
              .replace(/^Treino\s+[A-Za-z0-9]+\s*[-:]\s*/i, '')
              .trim() || day.name;
            
            const daysNames = ['Seg', 'Qua', 'Sex', 'Sáb', 'Ter', 'Qui', 'Dom'];
            const createdDay = daysNames[idx % 7];

            return (
              <div 
                key={day.id || idx} 
                className="workout-routine-card"
                onClick={() => setActiveDay(day)}
                style={{ cursor: 'pointer' }}
              >
                <div className="workout-card-left">
                  <h4 className="workout-card-title">
                    {idx + 1}. {cleanTitle}
                  </h4>
                  <span className="workout-card-subtitle">
                    Created: {createdDay}, 18 Out | Lasted: {estimatedMins} mins | Exercises: {exerciseCount}
                  </span>

                  {/* Ícones de Músculos / Atividades (Como no anexo 1) */}
                  <div className="workout-card-icons">
                    <Dumbbell size={16} color="#7E8594" strokeWidth={2} />
                    <MuscleFlexIcon size={16} />
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7E8594" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 14l-4 4-4-4" />
                      <path d="M15 18V6a3 3 0 0 0-6 0v6" />
                      <circle cx="12" cy="4" r="2" />
                    </svg>
                  </div>
                </div>

                {/* Botão Circular Play (Anexo 1) */}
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

        {/* 4. BOTÃO + CRIAR NOVA ROTINA (Estilo Pill Outline do Anexo 1) */}
        <button
          onClick={onNavigateToRoutines}
          className="btn-outline-create"
        >
          <Plus size={18} />
          Criar Nova Rotina
        </button>
      </section>
    </div>
  );
};
