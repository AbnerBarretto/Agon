import React, { useState } from 'react';
import type { Routine, RoutineDay, WorkoutSession, UserProfile } from '../types';
import { AgonStorageService } from '../services/storage';
import { ActiveWorkoutView } from '../components/ActiveWorkoutView';
import { AgonConfirmModal } from '../components/AgonConfirmModal';
import { Play, Plus, ArrowUpRight, Check, Flame, BellRing, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { formatVolumeDisplay } from '../utils/volumeFormat';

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
  const { lang, t, formatRelDate, formatNumber, getCatalogName } = useI18n();
  const activeRoutine: Routine | undefined = AgonStorageService.getActiveRoutine();
  const sessions = AgonStorageService.getWorkoutSessions();
  const volumeMetrics = AgonStorageService.getVolumeMetrics();
  const streakStatus = AgonStorageService.getStreakStatus(lang);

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

  const weeklyCargas = formatVolumeDisplay(volumeMetrics.weeklyVolumeKg, formatNumber);

  const [activeDay, setActiveDay] = useState<RoutineDay | null>(null);
  const [pendingDayToStart, setPendingDayToStart] = useState<RoutineDay | null>(null);
  const [isStreakAlertDismissed, setIsStreakAlertDismissed] = useState(false);

  const streakAlert = isStreakAlertDismissed ? null : AgonStorageService.getInAppStreakAlert(lang);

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
              {t('workout.greeting', { name: currentUser.name.split(' ')[0] })}
            </h1>
            <p className="page-subtitle">
              {streakStatus.currentStreakDays > 0
                ? t('workout.streakActive', {
                    count: streakStatus.currentStreakDays,
                    unit: streakStatus.currentStreakDays === 1 ? t('workout.daySingular') : t('workout.dayPlural')
                  })
                : t('workout.readyForToday')}
            </p>
          </div>
          {activeRoutine && (
            <button
              onClick={onNavigateToRoutines}
              className="btn-ghost"
              style={{ fontSize: '0.8rem', padding: '6px 10px' }}
            >
              <span>{getCatalogName(activeRoutine.id, activeRoutine.name)}</span>
              <ArrowUpRight size={14} />
            </button>
          )}
        </div>

        {/* Barra minimalista dos 7 dias da semana */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: '6px',
          marginBottom: streakAlert ? '16px' : '24px'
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

        {/* Alerta In-App de Sequência (visível apenas enquanto a streak estiver ativa) */}
        {streakAlert && (() => {
          const isUrgent = streakAlert.severity === 'urgent';
          const statusDotColor = isUrgent ? '#EF4444' : '#F59E0B';

          return (
            <div
              role="status"
              style={{
                padding: '16px',
                marginBottom: '20px',
                borderRadius: '18px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}
            >
              {/* Linha superior: pill minimalista de streak + escudos + dispensar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      backgroundColor: 'var(--bg-primary)',
                      border: '1px solid var(--divider)',
                      color: 'var(--text-primary)',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      letterSpacing: '0.01em'
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '7px',
                        height: '7px',
                        borderRadius: '50%',
                        backgroundColor: statusDotColor,
                        flexShrink: 0
                      }}
                    />
                    {isUrgent ? (
                      <Flame size={13} strokeWidth={2.3} style={{ color: statusDotColor }} />
                    ) : (
                      <BellRing size={12} strokeWidth={2.3} style={{ color: statusDotColor }} />
                    )}
                    <span className="tabular-nums">
                      {streakAlert.currentStreakDays}{' '}
                      {streakAlert.currentStreakDays === 1
                        ? t('workout.daySingular')
                        : t('workout.dayPlural')}
                    </span>
                  </span>

                  {/* Escudos semanais restantes (2 segmentos sutis) */}
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                    aria-hidden="true"
                  >
                    {[0, 1].map((idx) => (
                      <span
                        key={idx}
                        style={{
                          width: '14px',
                          height: '4px',
                          borderRadius: '999px',
                          backgroundColor:
                            idx < streakAlert.shieldsRemaining
                              ? 'var(--text-primary)'
                              : 'var(--divider)'
                        }}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsStreakAlertDismissed(true)}
                  aria-label={t('workout.streakAlertDismiss')}
                  style={{
                    width: '34px',
                    height: '34px',
                    margin: '-6px -6px -6px 0',
                    border: 'none',
                    borderRadius: '10px',
                    background: 'transparent',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Conteúdo limpo e direto */}
              <div>
                <strong
                  style={{
                    display: 'block',
                    fontFamily: 'var(--font-display)',
                    fontSize: '0.96rem',
                    fontWeight: 700,
                    lineHeight: 1.25,
                    letterSpacing: '-0.015em',
                    color: 'var(--text-primary)',
                    marginBottom: '4px'
                  }}
                >
                  {streakAlert.title}
                </strong>
                <p
                  style={{
                    fontSize: '0.83rem',
                    lineHeight: 1.45,
                    color: 'var(--text-secondary)',
                    margin: 0
                  }}
                >
                  {streakAlert.body}
                </p>
              </div>

              {/* Ação monocromática no padrão Agon */}
              {suggestedDay && (
                <button
                  type="button"
                  onClick={() => setPendingDayToStart(suggestedDay)}
                  style={{
                    width: '100%',
                    minHeight: '42px',
                    padding: '0 16px',
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-contrast)',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px'
                  }}
                >
                  <Play size={13} fill="currentColor" />
                  <span>{t('workout.streakAlertAction')}</span>
                </button>
              )}
            </div>
          );
        })()}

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
              {t('workout.metrics.workouts')}
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {weeklyWorkoutsCount}
            </span>
          </div>

          <div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px', whiteSpace: 'nowrap' }}>
              {t('workout.metrics.time')}
            </span>
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
              {formattedWeeklyTime}
            </span>
          </div>

          <div style={{ minWidth: 0 }}>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px', whiteSpace: 'nowrap' }}>
              {t('workout.metrics.volume')}
            </span>
            <span
              className="tabular-nums"
              style={{
                display: 'block',
                fontFamily: 'var(--font-display)',
                fontSize: '1.35rem',
                fontWeight: 800,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {weeklyCargas}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Destaque: Próximo Treino Sugerido */}
      {suggestedDay ? (
        <section>
          <span className="section-label">{t('workout.suggestedLabel')}</span>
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
                  {t('workout.dayExercises', { num: suggestedIdx + 1, count: suggestedDay.exercises.length })}
                </span>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', fontWeight: 800, letterSpacing: '-0.3px', lineHeight: 1.2 }}>
                  {getCatalogName(suggestedDay.id, cleanDayName(suggestedDay.name))}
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
                {formatRelDate(AgonStorageService.getLastDaySession(suggestedDay.id, suggestedDay.name)?.date)}
              </span>
              <span style={{ fontWeight: 600 }}>{t('workout.tapToStart')}</span>
            </div>
          </div>
        </section>
      ) : (
        <section className="surface-block" style={{ textAlign: 'center', padding: '32px 20px' }}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '16px', fontSize: '0.92rem' }}>
            {t('workout.emptyRoutineTitle')}
          </p>
          <button onClick={onNavigateToRoutines} className="btn-primary">
            <Plus size={18} />
            <span>{t('workout.createFirstRoutine')}</span>
          </button>
        </section>
      )}

      {/* 3. Todos os Dias da Rotina Ativa (Lista Limpa sem poluição) */}
      {routineDays.length > 0 && (
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span className="section-label" style={{ margin: 0 }}>
              {t('workout.allRoutineWorkouts', { count: routineDays.length })}
            </span>
            <button onClick={onNavigateToRoutines} className="btn-ghost" style={{ fontSize: '0.8rem', padding: '4px 8px' }}>
              {t('workout.editRoutineLink')}
            </button>
          </div>

          <div className="clean-list">
            {routineDays.map((dayItem, idx) => {
              const exerciseCount = dayItem.exercises.length;
              const lastSession = AgonStorageService.getLastDaySession(dayItem.id, dayItem.name);
              const lastDurationMins = lastSession
                ? Math.max(1, Math.round(lastSession.durationSeconds / 60))
                : null;
              const displayDayName = getCatalogName(dayItem.id, cleanDayName(dayItem.name));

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
                        {displayDayName}
                      </h4>
                    </div>

                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {exerciseCount} {exerciseCount === 1 ? t('workout.exerciseSingular') : t('workout.exercisePlural')}
                      {' • '}
                      {formatRelDate(lastSession?.date)}
                      {lastDurationMins ? ` (${lastDurationMins} ${t('workout.active.minutesShort')})` : ''}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingDayToStart(dayItem);
                    }}
                    className="icon-btn"
                    title={t('workout.startWorkoutTitle')}
                    aria-label={t('workout.startWorkoutAria', { name: displayDayName })}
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
          title: pendingDayToStart
            ? t('workout.confirmStartTitle', {
                name: getCatalogName(pendingDayToStart.id, cleanDayName(pendingDayToStart.name))
              })
            : '',
          message: pendingDayToStart
            ? t('workout.confirmStartMsg', {
                count: pendingDayToStart.exercises.length,
                exLabel:
                  pendingDayToStart.exercises.length === 1
                    ? t('workout.configuredSingular')
                    : t('workout.configuredPlural')
              })
            : '',
          confirmText: t('common.actions.continue'),
          cancelText: t('common.actions.cancel'),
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
