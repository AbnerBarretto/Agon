import React from 'react';
import { Flame, Plus, Trash2, Trophy } from 'lucide-react';
import type { WorkoutExerciseLog } from '../types';
import type { SessionExercisePR } from '../services/prEngine';
import { useI18n } from '../i18n';
import { formatWorkoutTimer } from '../services/workoutEngine';

interface FinishWorkoutModalProps {
  routineDayId: string;
  cleanDayTitle: string;
  secondsElapsed: number;
  totalVolumeKg: number;
  completedSetsCount: number;
  totalSetsCount: number;
  sessionPRs?: SessionExercisePR[];
  bodyweightInput: string;
  workoutNotes: string;
  onBodyweightChange: (val: string) => void;
  onNotesChange: (val: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}

export const FinishWorkoutModal: React.FC<FinishWorkoutModalProps> = ({
  routineDayId,
  cleanDayTitle,
  secondsElapsed,
  totalVolumeKg,
  completedSetsCount,
  totalSetsCount,
  sessionPRs = [],
  bodyweightInput,
  workoutNotes,
  onBodyweightChange,
  onNotesChange,
  onConfirm,
  onClose,
}) => {
  const { t, formatNumber, getCatalogName } = useI18n();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.6rem',
            fontWeight: 800,
            marginBottom: '4px',
          }}
        >
          {t('workout.active.summaryTitle')}
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
          {t('workout.active.summarySubtitle', {
            day: getCatalogName(routineDayId, cleanDayTitle),
            duration: formatWorkoutTimer(secondsElapsed),
          })}
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            marginBottom: '24px',
          }}
        >
          <div className="surface-block" style={{ padding: '14px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>
              {t('workout.active.totalVolumeLabel')}
            </span>
            <span
              className="tabular-nums"
              style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}
            >
              {formatNumber(totalVolumeKg)} kg
            </span>
          </div>

          <div className="surface-block" style={{ padding: '14px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>
              {t('workout.active.setsDoneLabel')}
            </span>
            <span
              className="tabular-nums"
              style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}
            >
              {t('workout.active.setsOfTotal', { done: completedSetsCount, total: totalSetsCount })}
            </span>
          </div>
        </div>

        {sessionPRs.length > 0 && (
          <div
            style={{
              backgroundColor: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.28)',
              borderRadius: '14px',
              padding: '12px 14px',
              marginBottom: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                color: '#D97706',
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: '0.84rem',
                marginBottom: '8px',
              }}
            >
              <Trophy size={15} />
              <span>{t('workout.active.prSummaryTitle', { count: sessionPRs.length })}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {sessionPRs.map((pr) => (
                <div
                  key={pr.exerciseId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.8rem',
                    gap: '8px',
                  }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {getCatalogName(pr.exerciseId, pr.exerciseName)}
                  </strong>
                  <span className="tabular-nums" style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {pr.weightKg}kg × {pr.reps} · {t('workout.active.prEst1rm', { value: pr.estimated1RM })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '24px' }}>
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
              }}
            >
              {t('workout.active.bodyweightLabel')}
            </label>
            <input
              type="text"
              inputMode="decimal"
              placeholder={t('workout.active.bodyweightPlaceholder')}
              value={bodyweightInput}
              onChange={(e) => onBodyweightChange(e.target.value)}
              className="agon-input"
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
              }}
            >
              {t('workout.active.notesLabel')}
            </label>
            <input
              type="text"
              placeholder={t('workout.active.notesPlaceholder')}
              value={workoutNotes}
              onChange={(e) => onNotesChange(e.target.value)}
              className="agon-input"
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button type="button" onClick={onConfirm} className="btn-primary">
            {t('workout.active.saveToHistory')}
          </button>
          <button type="button" onClick={onClose} className="btn-secondary">
            {t('workout.active.backToWorkout')}
          </button>
        </div>
      </div>
    </div>
  );
};

interface SetActionsModalProps {
  exercise: WorkoutExerciseLog;
  setIndex: number;
  onAddExtraSet: () => void;
  onAddWarmupSet: () => void;
  onRemoveSet: () => void;
  onClose: () => void;
}

export const SetActionsModal: React.FC<SetActionsModalProps> = ({
  exercise,
  setIndex,
  onAddExtraSet,
  onAddWarmupSet,
  onRemoveSet,
  onClose,
}) => {
  const { t, getCatalogName } = useI18n();
  const targetSet = exercise.sets[setIndex];
  if (!targetSet) return null;
  const canDelete = exercise.sets.length > 1;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '420px', padding: '24px 20px calc(28px + var(--safe-bottom))' }}
      >
        <div style={{ marginBottom: '18px' }}>
          <span
            style={{
              fontSize: '0.76rem',
              fontWeight: 600,
              color: 'var(--text-muted)',
              display: 'block',
              marginBottom: '2px',
            }}
          >
            {getCatalogName(exercise.exerciseId, exercise.exerciseName)}
          </span>
          <h3
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.2rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
            }}
          >
            {targetSet.isWarmup
              ? t('workout.active.warmupSetTitle')
              : t('workout.active.workingSetTitle', { num: targetSet.setNumber })}
          </h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            type="button"
            onClick={() => {
              onAddExtraSet();
              onClose();
            }}
            className="surface-row interactive"
            style={{ width: '100%', justifyContent: 'flex-start' }}
          >
            <Plus size={18} />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.94rem' }}>
              {t('workout.active.addAnotherSet')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onAddWarmupSet();
              onClose();
            }}
            className="surface-row interactive"
            style={{ width: '100%', justifyContent: 'flex-start' }}
          >
            <Flame size={18} color="#D97706" />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.94rem' }}>
              {t('workout.active.addWarmupSet')}
            </span>
          </button>

          <button
            type="button"
            disabled={!canDelete}
            onClick={() => {
              if (!canDelete) return;
              onRemoveSet();
              onClose();
            }}
            className="surface-row interactive"
            style={{
              width: '100%',
              justifyContent: 'flex-start',
              color: canDelete ? 'var(--accent-crimson)' : 'var(--text-muted)',
              opacity: canDelete ? 1 : 0.45,
              cursor: canDelete ? 'pointer' : 'not-allowed',
            }}
          >
            <Trash2 size={18} />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.94rem' }}>
              {canDelete ? t('workout.active.deleteSet') : t('workout.active.deleteSetMin')}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="btn-secondary"
            style={{ width: '100%', marginTop: '6px' }}
          >
            {t('common.actions.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
};
