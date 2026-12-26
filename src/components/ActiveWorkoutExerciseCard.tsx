import React from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  FileText,
  MoreVertical,
  Plus,
  StickyNote,
  Timer,
  Trophy,
} from 'lucide-react';
import type { WorkoutExerciseLog } from '../types';
import {
  calculateExerciseVolume,
  computeProgressiveOverloadHint,
  formatRestPillLabel,
  type PreviousExerciseRef,
} from '../services/workoutEngine';
import { detectSetPR, findBestPRSetIndex, type ExercisePRRecord } from '../services/prEngine';
import { useI18n } from '../i18n';

interface ActiveWorkoutExerciseCardProps {
  exercise: WorkoutExerciseLog;
  exIdx: number;
  isCollapsed: boolean;
  prevRef: PreviousExerciseRef | null | undefined;
  previousNote?: string;
  restSeconds: number;
  historicalPR?: ExercisePRRecord;
  onToggleCollapse: () => void;
  onOpenMuscleModal: () => void;
  onOpenRestSheet: () => void;
  onOpenNoteSheet: () => void;
  onOpenExerciseMenu: () => void;
  onOpenSetMenu: (setIdx: number) => void;
  onUpdateWeight: (setIdx: number, weightKg: number) => void;
  onUpdateReps: (setIdx: number, reps: number) => void;
  onToggleSetCompleted: (setIdx: number) => void;
  onOpenAddSetSheet: () => void;
}

export const ActiveWorkoutExerciseCard: React.FC<ActiveWorkoutExerciseCardProps> = ({
  exercise,
  exIdx,
  isCollapsed,
  prevRef,
  previousNote,
  restSeconds,
  historicalPR,
  onToggleCollapse,
  onOpenMuscleModal,
  onOpenRestSheet,
  onOpenNoteSheet,
  onOpenExerciseMenu,
  onOpenSetMenu,
  onUpdateWeight,
  onUpdateReps,
  onToggleSetCompleted,
  onOpenAddSetSheet,
}) => {
  const { t, formatNumber, getCatalogName } = useI18n();
  const doneCount = exercise.sets.filter((s) => s.completed).length;
  const totalSets = exercise.sets.length;
  const progressPct = totalSets > 0 ? Math.round((doneCount / totalSets) * 100) : 0;
  const allSetsDone = doneCount === totalSets && totalSets > 0;
  const exerciseVolumeKg = calculateExerciseVolume(exercise);
  const overloadHint = computeProgressiveOverloadHint(prevRef);
  const bestPRSetIdx = findBestPRSetIndex(exercise.sets, historicalPR);
  const hasNewPR = bestPRSetIdx !== null;
  const prevLabel = prevRef ? `${prevRef.bestWeightKg}kg × ${prevRef.bestReps}` : '—';
  const restLabel = formatRestPillLabel(restSeconds, t('workout.active.restOffLabel'));
  const displayedNote = exercise.notes?.trim() || previousNote?.trim();

  return (
    <section
      style={{
        position: 'relative',
        overflow: 'hidden',
        padding: isCollapsed ? '14px 16px' : '4px 0 24px',
        backgroundColor: isCollapsed ? 'var(--bg-surface)' : 'transparent',
        borderRadius: isCollapsed ? '14px' : '0',
        borderBottom: isCollapsed ? 'none' : '1px solid var(--divider)',
        opacity: allSetsDone && isCollapsed ? 0.8 : 1,
        transition: 'opacity 0.2s ease, background-color 0.2s ease',
      }}
    >
      {/* Micro-linha de progresso (2px) no topo do bloco quando há séries concluídas */}
      {progressPct > 0 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '2px',
            backgroundColor: 'transparent',
          }}
        >
          <div
            style={{
              width: `${progressPct}%`,
              height: '100%',
              backgroundColor: allSetsDone ? 'var(--accent-emerald)' : 'var(--accent-primary)',
              transition: 'width 0.25s ease, background-color 0.2s ease',
            }}
          />
        </div>
      )}
      {/* 1. Cabeçalho Minimalista (sem imagem, toque amplo para celular) */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          cursor: 'pointer',
          minHeight: '40px',
        }}
        onClick={onToggleCollapse}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenMuscleModal();
            }}
            title={t('workout.active.musclesBtn')}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              margin: 0,
              minWidth: 0,
              textAlign: 'left',
              cursor: 'pointer',
              maxWidth: '100%',
            }}
          >
            <h3
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.12rem',
                fontWeight: 800,
                letterSpacing: '-0.01em',
                color: allSetsDone ? 'var(--accent-emerald)' : 'var(--text-primary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {getCatalogName(exercise.exerciseId, exercise.exerciseName)}
            </h3>
          </button>
          {isCollapsed && hasNewPR && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                padding: '3px 8px',
                borderRadius: '999px',
                backgroundColor: 'rgba(245, 158, 11, 0.16)',
                color: '#D97706',
                fontSize: '0.7rem',
                fontWeight: 800,
                flexShrink: 0,
              }}
            >
              <Trophy size={11} />
              <span>{t('workout.active.prBadge')}</span>
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
          <span
            className="tabular-nums"
            style={{
              fontSize: '0.84rem',
              fontWeight: 700,
              color: allSetsDone ? 'var(--accent-emerald)' : 'var(--text-secondary)',
              marginRight: '2px',
              whiteSpace: 'nowrap',
            }}
          >
            {isCollapsed && exerciseVolumeKg > 0
              ? `${doneCount}/${totalSets} · ${formatNumber(exerciseVolumeKg)} kg`
              : `${doneCount}/${totalSets}`}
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
              width: '44px',
              height: '44px',
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
              borderRadius: '10px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <MoreVertical size={20} />
          </button>

          <span
            aria-hidden="true"
            style={{
              width: '28px',
              height: '40px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted)',
            }}
          >
            {isCollapsed ? <ChevronDown size={19} /> : <ChevronUp size={19} />}
          </span>
        </div>
      </div>

      {/* Nota do Personal (destacada quando a ficha foi prescrita por um treinador) */}
      {!isCollapsed && exercise.coachNote?.trim() && (
        <div
          className="coach-note-callout"
          style={{ marginTop: '8px', marginBottom: '2px' }}
          data-testid="coach-exercise-note"
        >
          <StickyNote size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong style={{ display: 'block', fontSize: '0.72rem', marginBottom: '1px' }}>
              Nota do Personal
            </strong>
            <span>{exercise.coachNote.trim()}</span>
          </div>
        </div>
      )}

      {!isCollapsed && (
        <div style={{ marginTop: '10px' }}>
          {/* Meta discreta de sobrecarga progressiva (hierarquia tipográfica limpa) */}
          {overloadHint && (
            <p
              className="tabular-nums"
              style={{
                fontSize: '0.82rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '12px',
              }}
            >
              {t('workout.active.overloadHint', {
                weight: overloadHint.weightKg,
                reps: overloadHint.reps,
                delta: overloadHint.deltaLabel,
              })}
            </p>
          )}

          {/* 2. Pílulas de Ação Rápida (Descanso · Nota — toque >= 40px) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: displayedNote ? '12px' : '16px' }}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenRestSheet();
              }}
              style={{
                minHeight: '40px',
                padding: '8px 14px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                transition: 'background-color 0.15s ease',
              }}
            >
              <Timer size={15} />
              <span>{t('workout.active.restPillLabel', { time: restLabel })}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenNoteSheet();
              }}
              style={{
                minHeight: '40px',
                padding: '8px 14px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                fontWeight: exercise.notes?.trim() ? 700 : 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                transition: 'background-color 0.15s ease',
              }}
            >
              <FileText size={15} />
              <span>{t('workout.active.notePillBtn')}</span>
            </button>
          </div>

          {displayedNote && (
            <button
              type="button"
              onClick={onOpenNoteSheet}
              style={{
                width: '100%',
                textAlign: 'left',
                border: 'none',
                borderLeft: '2px solid var(--text-muted)',
                background: 'transparent',
                padding: '4px 0 4px 10px',
                marginBottom: '14px',
                fontSize: '0.83rem',
                lineHeight: 1.4,
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              {exercise.notes?.trim()
                ? exercise.notes.trim()
                : t('workout.active.notePreviousLabel', { note: displayedNote })}
            </button>
          )}

          {/* 3. Tabela de Séries estilo Hevy (5 colunas: SÉRIE | ANTERIOR | KG | REPS | ✓) */}
          <div className="set-table-header">
            <span>{t('workout.active.colSet')}</span>
            <span>{t('workout.active.colPrev')}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
              <Dumbbell size={12} />
              <span>{t('workout.active.colKg')}</span>
            </span>
            <span>{t('workout.active.colReps')}</span>
            <span aria-label={t('workout.active.colDone')} style={{ display: 'inline-flex', justifyContent: 'center' }}>
              <Check size={14} strokeWidth={2.5} />
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
                          borderRadius: '12px',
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
                        width: '38px',
                        height: '44px',
                        borderRadius: '10px',
                        border: 'none',
                        backgroundColor: s.isWarmup
                          ? 'rgba(245, 158, 11, 0.16)'
                          : s.setType === 'failure'
                            ? 'rgba(239, 68, 68, 0.16)'
                            : s.setType === 'dropset'
                              ? 'rgba(139, 92, 246, 0.16)'
                              : 'var(--bg-input)',
                        fontFamily: 'var(--font-display)',
                        fontWeight: 800,
                        fontSize: '0.94rem',
                        color: s.completed
                          ? 'var(--accent-emerald)'
                          : s.isWarmup
                            ? '#D97706'
                            : s.setType === 'failure'
                              ? '#EF4444'
                              : s.setType === 'dropset'
                                ? '#8B5CF6'
                                : 'var(--text-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto',
                        cursor: 'pointer',
                      }}
                    >
                      {s.isWarmup
                        ? 'A'
                        : s.setType === 'failure'
                          ? 'F'
                          : s.setType === 'dropset'
                            ? 'D'
                            : s.setNumber}
                    </button>

                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        color: 'var(--text-muted)',
                        textAlign: 'center',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {prevLabel}
                    </span>

                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      value={s.weightKg === 0 ? '' : s.weightKg}
                      placeholder="0"
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        onUpdateWeight(
                          sIdx,
                          e.target.value === '' ? 0 : Math.max(0, parseFloat(e.target.value) || 0)
                        )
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
                        onUpdateReps(
                          sIdx,
                          e.target.value === '' ? 0 : Math.max(0, parseInt(e.target.value, 10) || 0)
                        )
                      }
                      className="set-input"
                      aria-label={t('workout.active.repsAria', { num: s.setNumber })}
                    />

                    <button
                      type="button"
                      onClick={() => onToggleSetCompleted(sIdx)}
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '12px',
                        border: 'none',
                        backgroundColor: s.completed ? 'var(--accent-primary)' : 'var(--bg-input)',
                        color: s.completed ? 'var(--accent-contrast)' : 'var(--text-muted)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        margin: '0 auto',
                        transition: 'background-color 0.15s ease, color 0.15s ease',
                      }}
                      aria-label={t('workout.active.completeAria', { num: s.setNumber })}
                    >
                      <Check size={20} strokeWidth={2.7} />
                    </button>
                  </div>

                  {isSetPR && setPR && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '3px 10px 0',
                        color: '#D97706',
                        fontSize: '0.74rem',
                        fontWeight: 800,
                      }}
                    >
                      <Trophy size={12} />
                      <span>{t('workout.active.prBadge')}</span>
                      <span style={{ opacity: 0.78, fontWeight: 600 }}>
                        · {t('workout.active.prEst1rm', { value: setPR.estimated1RM })}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 4. Botão Largo Full-Width "+ Adicionar série" (abre Bottom Sheet de tipo de série) */}
          <button
            type="button"
            onClick={onOpenAddSetSheet}
            style={{
              width: '100%',
              minHeight: '46px',
              marginTop: '14px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: 'var(--bg-input)',
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-display)',
              fontSize: '0.94rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer',
            }}
          >
            <Plus size={18} strokeWidth={2.4} />
            <span>{t('workout.active.addSet')}</span>
          </button>
        </div>
      )}
    </section>
  );
};
