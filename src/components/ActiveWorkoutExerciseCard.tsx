import React from 'react';
import { Activity, Check, ChevronDown, ChevronUp, MoreHorizontal, Plus, Trophy } from 'lucide-react';
import type { WorkoutExerciseLog } from '../types';
import type { PreviousExerciseRef } from '../services/workoutEngine';
import { detectSetPR, findBestPRSetIndex, type ExercisePRRecord } from '../services/prEngine';
import { useI18n } from '../i18n';

interface ActiveWorkoutExerciseCardProps {
  exercise: WorkoutExerciseLog;
  exIdx: number;
  isCollapsed: boolean;
  prevRef: PreviousExerciseRef | null | undefined;
  historicalPR?: ExercisePRRecord;
  onToggleCollapse: () => void;
  onOpenMuscleModal: () => void;
  onOpenExerciseMenu: () => void;
  onOpenSetMenu: (setIdx: number) => void;
  onUpdateWeight: (setIdx: number, weightKg: number) => void;
  onUpdateReps: (setIdx: number, reps: number) => void;
  onToggleSetCompleted: (setIdx: number) => void;
  onAddExtraSet: () => void;
  onRemoveLastSet: () => void;
}

export const ActiveWorkoutExerciseCard: React.FC<ActiveWorkoutExerciseCardProps> = ({
  exercise,
  exIdx,
  isCollapsed,
  prevRef,
  historicalPR,
  onToggleCollapse,
  onOpenMuscleModal,
  onOpenExerciseMenu,
  onOpenSetMenu,
  onUpdateWeight,
  onUpdateReps,
  onToggleSetCompleted,
  onAddExtraSet,
  onRemoveLastSet,
}) => {
  const { t, getCatalogName } = useI18n();
  const doneCount = exercise.sets.filter((s) => s.completed).length;
  const allSetsDone = doneCount === exercise.sets.length && exercise.sets.length > 0;
  const bestPRSetIdx = findBestPRSetIndex(exercise.sets, historicalPR);
  const hasNewPR = bestPRSetIdx !== null;

  return (
    <div
      className="surface-block"
      style={{
        padding: isCollapsed ? '14px 18px' : '18px',
        opacity: allSetsDone && isCollapsed ? 0.72 : 1,
        border: '1px solid var(--border-medium)',
        transition: 'all 0.2s ease',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          cursor: 'pointer',
        }}
        onClick={onToggleCollapse}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              className="tabular-nums"
              style={{
                fontSize: '0.78rem',
                fontWeight: 700,
                color: allSetsDone ? 'var(--accent-emerald)' : 'var(--text-muted)',
              }}
            >
              {allSetsDone ? '✓' : `0${exIdx + 1}`}
            </span>
            <h3
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.05rem',
                fontWeight: 800,
                color: 'var(--text-primary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {getCatalogName(exercise.exerciseId, exercise.exerciseName)}
            </h3>
            {isCollapsed && hasNewPR && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  padding: '2px 7px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(245, 158, 11, 0.16)',
                  color: '#D97706',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                <Trophy size={11} />
                <span>{t('workout.active.prBadge')}</span>
              </span>
            )}
          </div>

          {!isCollapsed && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '3px' }}>
              <span
                className="tabular-nums"
                style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}
              >
                {prevRef
                  ? t('workout.active.lastSession', {
                      weight: prevRef.bestWeightKg,
                      reps: prevRef.bestReps,
                    })
                  : t('workout.active.firstTime')}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenMuscleModal();
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  cursor: 'pointer',
                }}
              >
                <Activity size={12} />
                <span>{t('workout.active.musclesBtn')}</span>
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          <span
            className="tabular-nums"
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              color: allSetsDone ? 'var(--accent-emerald)' : 'var(--text-secondary)',
            }}
          >
            {doneCount}/{exercise.sets.length}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenExerciseMenu();
            }}
            aria-label={t('workout.active.exerciseOptionsAria', {
              name: getCatalogName(exercise.exerciseId, exercise.exerciseName),
            })}
            title={t('workout.active.exerciseOptionsTitle')}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              padding: '4px',
              borderRadius: '8px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <MoreHorizontal size={18} />
          </button>
          {isCollapsed ? (
            <ChevronDown size={18} color="var(--text-muted)" />
          ) : (
            <ChevronUp size={18} color="var(--text-muted)" />
          )}
        </div>
      </div>

      {!isCollapsed && (
        <div style={{ marginTop: '16px' }}>
          <div className="set-table-header">
            <span>{t('workout.active.colSet')}</span>
            <span>{t('workout.active.colKg')}</span>
            <span>{t('workout.active.colReps')}</span>
            <span>{t('workout.active.colDone')}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {exercise.sets.map((s, sIdx) => {
              const isSetPR = sIdx === bestPRSetIdx;
              const setPR = isSetPR
                ? detectSetPR(s.weightKg, s.reps, s.isWarmup, historicalPR)
                : null;

              return (
                <div
                  key={`${exIdx}-${sIdx}-${s.isWarmup ? 'w' : s.setNumber}`}
                  data-pr-row={isSetPR ? 'true' : 'false'}
                  style={
                    isSetPR
                      ? {
                          borderRadius: '10px',
                          backgroundColor: 'rgba(245, 158, 11, 0.08)',
                          borderLeft: '3px solid #F59E0B',
                          paddingBottom: '6px',
                        }
                      : undefined
                  }
                >
                  <div className={`set-table-row ${s.completed ? 'completed' : ''}`}>
                    <button
                      type="button"
                      onClick={() => onOpenSetMenu(sIdx)}
                      className="tabular-nums"
                      title={t('workout.active.setOptionsTitle')}
                      style={{
                        width: '32px',
                        height: '34px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: s.isWarmup ? 'rgba(245, 158, 11, 0.14)' : 'var(--bg-input)',
                        fontFamily: 'var(--font-display)',
                        fontWeight: 800,
                        fontSize: '0.86rem',
                        color: s.completed
                          ? 'var(--accent-emerald)'
                          : s.isWarmup
                            ? '#D97706'
                            : 'var(--text-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto',
                        cursor: 'pointer',
                      }}
                    >
                      {s.isWarmup ? 'A' : s.setNumber}
                    </button>

                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      value={s.weightKg === 0 ? '' : s.weightKg}
                      placeholder="0"
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        onUpdateWeight(sIdx, e.target.value === '' ? 0 : Math.max(0, parseFloat(e.target.value) || 0))
                      }
                      className="set-input"
                      aria-label={t('workout.active.weightAria', { num: s.setNumber })}
                    />

                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      value={s.reps === 0 ? '' : s.reps}
                      placeholder="0"
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        onUpdateReps(sIdx, e.target.value === '' ? 0 : Math.max(0, parseInt(e.target.value, 10) || 0))
                      }
                      className="set-input"
                      aria-label={t('workout.active.repsAria', { num: s.setNumber })}
                    />

                    <button
                      type="button"
                      onClick={() => onToggleSetCompleted(sIdx)}
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        border: 'none',
                        backgroundColor: s.completed ? 'var(--accent-primary)' : 'var(--bg-input)',
                        color: s.completed ? 'var(--accent-contrast)' : 'var(--text-muted)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        margin: '0 auto',
                        transition: 'all 0.15s ease',
                      }}
                      aria-label={t('workout.active.completeAria', { num: s.setNumber })}
                    >
                      <Check size={18} strokeWidth={2.6} />
                    </button>
                  </div>

                  {isSetPR && setPR && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '2px 10px 0',
                        color: '#D97706',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                      }}
                    >
                      <Trophy size={11} />
                      <span>{t('workout.active.prBadge')}</span>
                      <span style={{ opacity: 0.75, fontWeight: 600 }}>
                        · {t('workout.active.prEst1rm', { value: setPR.estimated1RM })}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '12px',
              paddingTop: '10px',
              borderTop: '1px solid var(--divider)',
            }}
          >
            <button
              type="button"
              onClick={onAddExtraSet}
              className="btn-ghost"
              style={{ fontSize: '0.8rem', padding: '6px 10px' }}
            >
              <Plus size={14} />
              <span>{t('workout.active.addSet')}</span>
            </button>

            {exercise.sets.length > 1 && (
              <button
                type="button"
                onClick={onRemoveLastSet}
                className="btn-ghost"
                style={{ fontSize: '0.78rem', padding: '6px 10px', color: 'var(--text-muted)' }}
              >
                {t('workout.active.removeLastSet')}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
