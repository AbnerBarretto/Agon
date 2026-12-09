import React, { useState } from 'react';
import type { Routine, RoutineDay, WorkoutSession, UserProfile } from '../types';
import { AgonStorageService, formatRelativeDate } from '../services/storage';
import { ActiveWorkoutView } from '../components/ActiveWorkoutView';
import { AgonConfirmModal } from '../components/AgonConfirmModal';
import { Play, Plus, ArrowUpRight, Check } from 'lucide-react';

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
    : `${weeklyMins}m`;

  const weeklyCargas = volumeMetrics.weeklyVolumeKg > 0 
    ? `${volumeMetrics.weeklyVolumeKg.toLocaleString('pt-BR')} kg`
    : '0 kg';

  const [activeDay, setActiveDay] = useState<RoutineDay | null>(null);
  const [pendingDayToStart, setPendingDayToStart] = useState<RoutineDay | null>(null);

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

  const routineDays = activeRoutine?.days || [];

  // Descobrir qual é o próximo treino sugerido com base no último treino feito
  const getSuggestedDayIndex = (): number => {
    if (routineDays.length === 0) return 0;
    const lastSession = sessions[0];
    if (!lastSession) return 0;
    const lastIdx = routineDays.findIndex(
      d => d.id === lastSession.routineDayId || d.name === lastSession.dayName
    );
    if (lastIdx >= 0) {
      return (lastIdx + 1) % routineDays.length;
    }
    return 0;
  };

  const suggestedIdx = getSuggestedDayIndex();
  const suggestedDay = routineDays[suggestedIdx];

  const cleanDayName = (rawName: string) =>
    rawName.replace(/^Treino\s+[A-Za-z0-9]+\s*[-:]\s*/i, '').trim() || rawName;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* 1. Cabeçalho Direto e Resumo Semanal */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '20px' }}>
          <div>
            <h1 className="page-title">
              Olá, {currentUser.name.split(' ')[0]}
            </h1>
            <p className="page-subtitle">
              {streakStatus.currentStreakDays > 0
                ? `${streakStatus.currentStreakDays} ${streakStatus.currentStreakDays === 1 ? 'dia' : 'dias'} de sequência ativa`
                : 'Pronto para o treino de hoje'}
            </p>
          </div>
          {activeRoutine && (
            <button
              onClick={onNavigateToRoutines}
              className="btn-ghost"
              style={{ fontSize: '0.8rem', padding: '6px 10px' }}
            >
              <span>{activeRoutine.name}</span>
              <ArrowUpRight size={14} />
            </button>
          )}
        </div>

        {/* Barra minimalista dos 7 dias da semana */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: '6px',
          marginBottom: '24px'
        }}>
          {streakStatus.weekDaysStatus.map((wd) => (
            <div
              key={wd.dateKey}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 4px',
                borderRadius: '12px',
                backgroundColor: wd.trained
                  ? 'var(--accent-primary)'
                  : wd.isToday
                    ? 'var(--bg-surface)'
                    : 'transparent',
                color: wd.trained ? 'var(--accent-contrast)' : 'var(--text-primary)'
              }}
            >
              <span style={{
                fontSize: '0.7rem',
                fontWeight: 600,
                opacity: wd.trained ? 0.85 : wd.isToday ? 1 : 0.5
              }}>
                {wd.dayName}
              </span>
              <div style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                fontWeight: 700
              }}>
                {wd.trained ? (
                  <Check size={14} strokeWidth={3} />
                ) : (
                  <span style={{
                    width: wd.isToday ? '6px' : '4px',
                    height: wd.isToday ? '6px' : '4px',
                    borderRadius: '50%',
                    backgroundColor: wd.isToday ? 'var(--text-primary)' : 'var(--text-muted)'
                  }} />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Métricas da Semana em Tipografia Tabular Limpa */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '12px',
          paddingTop: '16px',
          borderTop: '1px solid var(--divider)'
        }}>
          <div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px', whiteSpace: 'nowrap' }}>
              Treinos
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {weeklyWorkoutsCount}
            </span>
          </div>

          <div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px', whiteSpace: 'nowrap' }}>
              Tempo
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {formattedWeeklyTime}
            </span>
          </div>

          <div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px', whiteSpace: 'nowrap' }}>
              Volume
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {weeklyCargas}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Destaque: Próximo Treino Sugerido */}
      {suggestedDay ? (
        <section>
          <span className="section-label">Próximo treino sugerido</span>
          <div
            onClick={() => setPendingDayToStart(suggestedDay)}
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast)',
              borderRadius: '20px',
              padding: '22px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              transition: 'transform 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
              <div>
                <span style={{ fontSize: '0.76rem', opacity: 0.7, fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                  Dia {suggestedIdx + 1} • {suggestedDay.exercises.length} exercícios
                </span>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', fontWeight: 800, letterSpacing: '-0.3px', lineHeight: 1.2 }}>
                  {cleanDayName(suggestedDay.name)}
                </h2>
              </div>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                backgroundColor: 'var(--accent-contrast)',
                color: 'var(--accent-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Play size={18} fill="currentColor" style={{ marginLeft: '2px' }} />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.82rem', opacity: 0.8 }}>
              <span>
                {formatRelativeDate(AgonStorageService.getLastDaySession(suggestedDay.id, suggestedDay.name)?.date)}
              </span>
              <span style={{ fontWeight: 600 }}>Toque para iniciar →</span>
            </div>
          </div>
        </section>
      ) : (
        <section className="surface-block" style={{ textAlign: 'center', padding: '32px 20px' }}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '16px', fontSize: '0.92rem' }}>
            Você ainda não tem dias configurados na sua rotina ativa.
          </p>
          <button onClick={onNavigateToRoutines} className="btn-primary">
            <Plus size={18} />
            <span>Criar primeira rotina</span>
          </button>
        </section>
      )}

      {/* 3. Todos os Dias da Rotina Ativa (Lista Limpa sem poluição) */}
      {routineDays.length > 0 && (
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span className="section-label" style={{ margin: 0 }}>
              Todos os treinos da ficha ({routineDays.length})
            </span>
            <button onClick={onNavigateToRoutines} className="btn-ghost" style={{ fontSize: '0.8rem', padding: '4px 8px' }}>
              Editar ficha
            </button>
          </div>

          <div className="clean-list">
            {routineDays.map((dayItem, idx) => {
              const exerciseCount = dayItem.exercises.length;
              const lastSession = AgonStorageService.getLastDaySession(dayItem.id, dayItem.name);
              const lastDurationMins = lastSession
                ? Math.max(1, Math.round(lastSession.durationSeconds / 60))
                : null;

              return (
                <div
                  key={dayItem.id || idx}
                  className="clean-list-item"
                  onClick={() => setPendingDayToStart(dayItem)}
                  style={{ cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="tabular-nums" style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                        0{idx + 1}
                      </span>
                      <h4 style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '1.05rem',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {cleanDayName(dayItem.name)}
                      </h4>
                    </div>

                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {exerciseCount} {exerciseCount === 1 ? 'exercício' : 'exercícios'}
                      {' • '}
                      {formatRelativeDate(lastSession?.date)}
                      {lastDurationMins ? ` (${lastDurationMins} min)` : ''}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingDayToStart(dayItem);
                    }}
                    className="icon-btn"
                    title="Iniciar treino"
                    aria-label={`Iniciar ${cleanDayName(dayItem.name)}`}
                  >
                    <Play size={15} fill="currentColor" style={{ marginLeft: '2px' }} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <AgonConfirmModal
        modal={{
          isOpen: !!pendingDayToStart,
          type: 'info',
          title: pendingDayToStart ? `Iniciar ${cleanDayName(pendingDayToStart.name)}?` : '',
          message: pendingDayToStart
            ? `${pendingDayToStart.exercises.length} ${pendingDayToStart.exercises.length === 1 ? 'exercício configurado' : 'exercícios configurados'}. Ao continuar, o cronômetro do treino começará a contar.`
            : '',
          confirmText: 'Continuar',
          cancelText: 'Cancelar',
          onConfirm: () => {
            if (pendingDayToStart) {
              setActiveDay(pendingDayToStart);
              setPendingDayToStart(null);
            }
          },
          onCancel: () => setPendingDayToStart(null)
        }}
        onClose={() => setPendingDayToStart(null)}
      />
    </div>
  );
};
