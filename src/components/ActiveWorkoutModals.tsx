import React, { useState } from 'react';
import { formatVolumeDisplay } from '../utils/volumeFormat';
import { AgonStreakMascot } from './AgonStreakMascot';
import {
  Activity,
  ArrowDownCircle,
  Dumbbell,
  Flame,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Timer,
  Trash2,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import type {
  ExerciseDefinition,
  WorkoutEffortFeedback,
  WorkoutExerciseLog,
  WorkoutSetType
} from '../types';
import type { SessionExercisePR } from '../services/prEngine';
import { AgonStorageService } from '../services/storage';
import { useI18n } from '../i18n';
import {
  calculateBarbellPlates,
  formatRestPillLabel,
  formatWorkoutTimer,
} from '../services/workoutEngine';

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
  effortFeedback?: WorkoutEffortFeedback;
  onBodyweightChange: (val: string) => void;
  onNotesChange: (val: string) => void;
  onEffortFeedbackChange?: (val: WorkoutEffortFeedback) => void;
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
  effortFeedback,
  onBodyweightChange,
  onNotesChange,
  onEffortFeedbackChange,
  onConfirm,
  onClose,
}) => {
  const { t, formatNumber, getCatalogName } = useI18n();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '20px',
          }}
        >
          <div style={{ minWidth: 0 }}>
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
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
              {t('workout.active.summarySubtitle', {
                day: getCatalogName(routineDayId, cleanDayTitle),
                duration: formatWorkoutTimer(secondsElapsed),
              })}
            </p>
          </div>
          <div style={{ flexShrink: 0 }}>
            <AgonStreakMascot mood="celebrate" size={68} />
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            marginBottom: '24px',
          }}
        >
          <div className="surface-block" style={{ padding: '14px', minWidth: 0 }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>
              {t('workout.active.totalVolumeLabel')}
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
              {formatVolumeDisplay(totalVolumeKg, formatNumber)}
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

          {onEffortFeedbackChange && (
            <div>
              <label
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  display: 'block',
                  marginBottom: '6px',
                }}
              >
                Como sentiu o esforço do treino? (opcional)
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {(
                  [
                    { id: 'easy', label: 'Fácil' },
                    { id: 'ideal', label: 'Ideal' },
                    { id: 'hard', label: 'Pesado' }
                  ] as const
                ).map((opt) => {
                  const active = effortFeedback === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onEffortFeedbackChange(opt.id)}
                      style={{
                        minHeight: '38px',
                        borderRadius: '10px',
                        border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                        backgroundColor: active ? 'rgba(41, 98, 255, 0.14)' : 'var(--bg-input)',
                        color: active ? 'var(--accent-primary)' : 'var(--text-primary)',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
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
            <Flame size={18} />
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

interface ExerciseActionsModalProps {
  exercise: WorkoutExerciseLog;
  isCoachLocked?: boolean;
  onOpenMuscles: () => void;
  onReplaceExercise: () => void;
  onAddExerciseBelow: () => void;
  onOpenPlateCalculator: () => void;
  onRemoveExercise: () => void;
  onClose: () => void;
}

export const ExerciseActionsModal: React.FC<ExerciseActionsModalProps> = ({
  exercise,
  isCoachLocked = false,
  onOpenMuscles,
  onReplaceExercise,
  onAddExerciseBelow,
  onOpenPlateCalculator,
  onRemoveExercise,
  onClose,
}) => {
  const { t, getCatalogName } = useI18n();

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
            {t('workout.active.exerciseOptionsTitle')}
          </span>
          <h3
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.2rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
            }}
          >
            {getCatalogName(exercise.exerciseId, exercise.exerciseName)}
          </h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenMuscles();
            }}
            className="surface-row interactive"
            style={{ width: '100%', justifyContent: 'flex-start' }}
          >
            <Activity size={18} />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.94rem' }}>
              {t('workout.active.musclesBtn')}
            </span>
          </button>

          {!isCoachLocked && (
            <button
              type="button"
              onClick={onReplaceExercise}
              className="surface-row interactive"
              style={{ width: '100%', justifyContent: 'flex-start' }}
            >
              <RefreshCw size={18} />
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.94rem' }}>
                {t('workout.active.replaceExercise')}
              </span>
            </button>
          )}

          {!isCoachLocked && (
            <button
              type="button"
              onClick={onAddExerciseBelow}
              className="surface-row interactive"
              style={{ width: '100%', justifyContent: 'flex-start' }}
            >
              <Plus size={18} />
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.94rem' }}>
                {t('workout.active.addExerciseBelow')}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenPlateCalculator}
            className="surface-row interactive"
            style={{ width: '100%', justifyContent: 'flex-start' }}
          >
            <Dumbbell size={18} />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.94rem' }}>
              {t('workout.active.plateCalcAction')}
            </span>
          </button>

          {!isCoachLocked && (
            <button
              type="button"
              onClick={onRemoveExercise}
              className="surface-row interactive"
              style={{
                width: '100%',
                justifyContent: 'flex-start',
                color: 'var(--accent-crimson)',
              }}
            >
              <Trash2 size={18} />
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.94rem' }}>
                {t('workout.active.deleteExercise')}
              </span>
            </button>
          )}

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

interface ExercisePickerModalProps {
  mode: 'add' | 'replace';
  onSelect: (def: ExerciseDefinition) => void;
  onClose: () => void;
}

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  mode,
  onSelect,
  onClose,
}) => {
  const { t, getCatalogName } = useI18n();
  const [query, setQuery] = useState('');
  const allExercises = AgonStorageService.getAllExercises();
  const normalized = query.trim().toLowerCase();

  const filtered = normalized
    ? allExercises.filter((ex) => {
        const localized = getCatalogName(ex.id, ex.name).toLowerCase();
        return localized.includes(normalized) || ex.name.toLowerCase().includes(normalized);
      })
    : allExercises;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '480px',
          maxHeight: '82vh',
          display: 'flex',
          flexDirection: 'column',
          padding: '22px 20px calc(24px + var(--safe-bottom))',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '14px',
          }}
        >
          <h3
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.15rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
            }}
          >
            {mode === 'replace'
              ? t('workout.active.replaceExerciseTitle')
              : t('workout.active.addExerciseTitle')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.actions.close')}
            className="icon-btn"
            style={{ backgroundColor: 'transparent' }}
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'var(--bg-input)',
            borderRadius: '10px',
            padding: '10px 12px',
            marginBottom: '12px',
          }}
        >
          <Search size={16} color="var(--text-muted)" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('workout.active.searchExercisePlaceholder')}
            aria-label={t('workout.active.searchExercisePlaceholder')}
            autoFocus
            style={{
              border: 'none',
              outline: 'none',
              background: 'transparent',
              width: '100%',
              fontSize: '0.9rem',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        <div
          style={{
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            paddingRight: '2px',
          }}
        >
          {filtered.length === 0 ? (
            <p
              style={{
                textAlign: 'center',
                padding: '24px 12px',
                fontSize: '0.86rem',
                color: 'var(--text-secondary)',
              }}
            >
              {t('workout.active.searchExerciseEmpty')}
            </p>
          ) : (
            filtered.slice(0, 60).map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => onSelect(ex)}
                className="surface-row interactive"
                style={{ width: '100%', justifyContent: 'space-between', padding: '12px 14px' }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    textAlign: 'left',
                  }}
                >
                  {getCatalogName(ex.id, ex.name)}
                </span>
                <Plus size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

interface UpdateRoutinePromptModalProps {
  onUpdateRoutine: () => void;
  onKeepOnlyThisSession: () => void;
  onClose: () => void;
}

export const UpdateRoutinePromptModal: React.FC<UpdateRoutinePromptModalProps> = ({
  onUpdateRoutine,
  onKeepOnlyThisSession,
  onClose,
}) => {
  const { t } = useI18n();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '420px', padding: '24px 20px calc(28px + var(--safe-bottom))' }}
      >
        <h3
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.22rem',
            fontWeight: 800,
            color: 'var(--text-primary)',
            marginBottom: '8px',
          }}
        >
          {t('workout.active.updateRoutineTitle')}
        </h3>
        <p
          style={{
            fontSize: '0.88rem',
            color: 'var(--text-secondary)',
            lineHeight: 1.5,
            marginBottom: '20px',
          }}
        >
          {t('workout.active.updateRoutineMsg')}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            type="button"
            onClick={onUpdateRoutine}
            className="btn-primary"
            style={{ width: '100%' }}
          >
            {t('workout.active.updateRoutineConfirm')}
          </button>
          <button
            type="button"
            onClick={onKeepOnlyThisSession}
            className="btn-secondary"
            style={{ width: '100%' }}
          >
            {t('workout.active.updateRoutineSkip')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            {t('workout.active.backToWorkout')}
          </button>
        </div>
      </div>
    </div>
  );
};

interface AddSetTypeBottomSheetProps {
  exercise: WorkoutExerciseLog;
  onSelectType: (setType: WorkoutSetType) => void;
  onClose: () => void;
}

export const AddSetTypeBottomSheet: React.FC<AddSetTypeBottomSheetProps> = ({
  exercise,
  onSelectType,
  onClose,
}) => {
  const { t, getCatalogName } = useI18n();

  const options: Array<{
    type: WorkoutSetType;
    title: string;
    desc: string;
    icon: React.ReactNode;
  }> = [
    {
      type: 'normal',
      title: t('workout.active.addNormalSet'),
      desc: t('workout.active.addNormalSetDesc'),
      icon: <Plus size={19} />,
    },
    {
      type: 'warmup',
      title: t('workout.active.addWarmupSetShort'),
      desc: t('workout.active.addWarmupSetDesc'),
      icon: <Flame size={19} />,
    },
    {
      type: 'failure',
      title: t('workout.active.addFailureSet'),
      desc: t('workout.active.addFailureSetDesc'),
      icon: <Zap size={19} />,
    },
    {
      type: 'dropset',
      title: t('workout.active.addDropset'),
      desc: t('workout.active.addDropsetDesc'),
      icon: <ArrowDownCircle size={19} />,
    },
  ];

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      style={{ alignItems: 'flex-end', padding: 0 }}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={t('workout.active.addSetSheetTitle')}
        style={{
          width: '100%',
          maxWidth: '520px',
          borderRadius: '22px 22px 0 0',
          padding: '12px 20px calc(28px + var(--safe-bottom))',
          margin: '0 auto',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '4px',
            borderRadius: '999px',
            backgroundColor: 'var(--divider)',
            margin: '0 auto 16px',
          }}
        />

        <div style={{ marginBottom: '16px' }}>
          <span
            style={{
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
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
            {t('workout.active.addSetSheetTitle')}
          </h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {options.map((opt) => (
            <button
              key={opt.type}
              type="button"
              onClick={() => {
                onSelectType(opt.type);
                onClose();
              }}
              className="surface-row interactive"
              style={{
                width: '100%',
                justifyContent: 'flex-start',
                gap: '12px',
                padding: '14px 14px',
                textAlign: 'left',
              }}
            >
              <span style={{ display: 'flex', flexShrink: 0, color: 'var(--text-primary)' }}>{opt.icon}</span>
              <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <strong
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    color: 'var(--text-primary)',
                  }}
                >
                  {opt.title}
                </strong>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {opt.desc}
                </span>
              </span>
            </button>
          ))}

          <button
            type="button"
            onClick={onClose}
            className="btn-secondary"
            style={{ width: '100%', marginTop: '6px', minHeight: '44px' }}
          >
            {t('common.actions.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
};

interface ExerciseRestBottomSheetProps {
  exercise: WorkoutExerciseLog;
  currentSeconds: number;
  onChangeSeconds: (seconds: number) => void;
  onClose: () => void;
}

const REST_PRESETS = [0, 30, 45, 60, 90, 120, 180] as const;

export const ExerciseRestBottomSheet: React.FC<ExerciseRestBottomSheetProps> = ({
  exercise,
  currentSeconds,
  onChangeSeconds,
  onClose,
}) => {
  const { t, getCatalogName } = useI18n();
  const formatted = formatRestPillLabel(currentSeconds, t('workout.active.restOffLabel'));

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      style={{ alignItems: 'flex-end', padding: 0 }}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={t('workout.active.restSheetTitle')}
        style={{
          width: '100%',
          maxWidth: '520px',
          borderRadius: '22px 22px 0 0',
          padding: '12px 20px calc(28px + var(--safe-bottom))',
          margin: '0 auto',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '4px',
            borderRadius: '999px',
            backgroundColor: 'var(--divider)',
            margin: '0 auto 16px',
          }}
        />

        <div style={{ marginBottom: '14px' }}>
          <span
            style={{
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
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
            {t('workout.active.restSheetTitle')}
          </h3>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {t('workout.active.restSheetDesc')}
          </p>
        </div>

        {/* Ajuste fino -15s / valor atual / +15s */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '12px 14px',
            borderRadius: '14px',
            backgroundColor: 'var(--bg-surface)',
            marginBottom: '14px',
          }}
        >
          <button
            type="button"
            onClick={() => onChangeSeconds(Math.max(0, currentSeconds - 15))}
            className="btn-secondary"
            style={{ minWidth: '56px', minHeight: '44px', padding: '8px 12px', fontWeight: 700 }}
          >
            <Minus size={15} />
            <span>15s</span>
          </button>

          <div
            className="tabular-nums"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontFamily: 'var(--font-display)',
              fontSize: '1.25rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
            }}
          >
            <Timer size={18} />
            <span>{formatted}</span>
          </div>

          <button
            type="button"
            onClick={() => onChangeSeconds(Math.min(600, currentSeconds + 15))}
            className="btn-secondary"
            style={{ minWidth: '56px', minHeight: '44px', padding: '8px 12px', fontWeight: 700 }}
          >
            <Plus size={15} />
            <span>15s</span>
          </button>
        </div>

        {/* Presets rápidos */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '8px',
            marginBottom: '16px',
          }}
        >
          {REST_PRESETS.map((sec) => {
            const active = currentSeconds === sec;
            const label = formatRestPillLabel(sec, t('workout.active.restOffLabel'));
            return (
              <button
                key={sec}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onChangeSeconds(sec);
                  onClose();
                }}
                style={{
                  minHeight: '44px',
                  borderRadius: '10px',
                  border: active ? '1.5px solid var(--accent-primary)' : '1px solid var(--divider)',
                  backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-input)',
                  color: active ? 'var(--accent-contrast)' : 'var(--text-primary)',
                  fontFamily: 'var(--font-display)',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-primary"
          style={{ width: '100%', minHeight: '46px' }}
        >
          {t('common.actions.close')}
        </button>
      </div>
    </div>
  );
};

interface ExerciseNoteBottomSheetProps {
  exercise: WorkoutExerciseLog;
  previousNote?: string;
  onSave: (note: string) => void;
  onClose: () => void;
}

export const ExerciseNoteBottomSheet: React.FC<ExerciseNoteBottomSheetProps> = ({
  exercise,
  previousNote,
  onSave,
  onClose,
}) => {
  const { t, getCatalogName } = useI18n();
  const [draft, setDraft] = useState(exercise.notes || '');

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      style={{ alignItems: 'flex-end', padding: 0 }}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={t('workout.active.noteSheetTitle')}
        style={{
          width: '100%',
          maxWidth: '520px',
          borderRadius: '22px 22px 0 0',
          padding: '12px 20px calc(28px + var(--safe-bottom))',
          margin: '0 auto',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '4px',
            borderRadius: '999px',
            backgroundColor: 'var(--divider)',
            margin: '0 auto 16px',
          }}
        />

        <div style={{ marginBottom: '14px' }}>
          <span
            style={{
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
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
            {t('workout.active.noteSheetTitle')}
          </h3>
        </div>

        {previousNote && (
          <p
            style={{
              fontSize: '0.83rem',
              color: 'var(--text-secondary)',
              borderLeft: '2px solid var(--text-muted)',
              paddingLeft: '10px',
              marginBottom: '12px',
              lineHeight: 1.45,
            }}
          >
            {t('workout.active.notePreviousLabel', { note: previousNote })}
          </p>
        )}

        <textarea
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t('workout.active.noteSheetPlaceholder')}
          aria-label={t('workout.active.noteSheetTitle')}
          autoFocus
          className="agon-input"
          style={{ width: '100%', resize: 'none', marginBottom: '14px', fontSize: '0.94rem' }}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="btn-primary"
            style={{ width: '100%', minHeight: '46px' }}
          >
            {t('workout.active.noteSaveBtn')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary"
            style={{ width: '100%', minHeight: '44px' }}
          >
            {t('common.actions.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
};

interface PlateCalculatorBottomSheetProps {
  exercise: WorkoutExerciseLog;
  initialWeightKg: number;
  onClose: () => void;
}

const BAR_WEIGHTS = [20, 15, 10] as const;

function getPlateHeightPx(plateKg: number): number {
  if (plateKg >= 20) return 68;
  if (plateKg >= 15) return 58;
  if (plateKg >= 10) return 48;
  if (plateKg >= 5) return 38;
  return 28;
}

export const PlateCalculatorBottomSheet: React.FC<PlateCalculatorBottomSheetProps> = ({
  exercise,
  initialWeightKg,
  onClose,
}) => {
  const { t, getCatalogName } = useI18n();
  const [targetWeight, setTargetWeight] = useState<string>(String(initialWeightKg || 60));
  const [barWeight, setBarWeight] = useState<number>(20);

  const numericTarget = Math.max(0, parseFloat(targetWeight.replace(',', '.')) || 0);
  const breakdown = calculateBarbellPlates(numericTarget, barWeight);

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      style={{ alignItems: 'flex-end', padding: 0 }}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={t('workout.active.plateCalcTitle')}
        style={{
          width: '100%',
          maxWidth: '520px',
          borderRadius: '22px 22px 0 0',
          padding: '12px 20px calc(28px + var(--safe-bottom))',
          margin: '0 auto',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '4px',
            borderRadius: '999px',
            backgroundColor: 'var(--divider)',
            margin: '0 auto 16px',
          }}
        />

        <div style={{ marginBottom: '16px' }}>
          <span
            style={{
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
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
            {t('workout.active.plateCalcTitle')}
          </h3>
        </div>

        {/* Diagrama minimalista da barra + anilhas por lado */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '92px',
            padding: '12px 8px',
            borderRadius: '14px',
            backgroundColor: 'var(--bg-surface)',
            marginBottom: '14px',
            overflowX: 'auto',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {/* Lado esquerdo (espelhado) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '3px', flexDirection: 'row-reverse' }}>
              {breakdown.perSide.map((p, i) => (
                <div
                  key={`l-${i}`}
                  style={{
                    width: p >= 15 ? '14px' : '11px',
                    height: `${getPlateHeightPx(p)}px`,
                    borderRadius: '4px',
                    backgroundColor: 'var(--text-primary)',
                    opacity: p >= 20 ? 1 : p >= 10 ? 0.82 : 0.62,
                  }}
                  title={`${p} kg`}
                />
              ))}
            </div>

            {/* Barra central */}
            <div
              className="tabular-nums"
              style={{
                width: '96px',
                height: '10px',
                backgroundColor: 'var(--text-muted)',
                borderRadius: '2px',
                margin: '0 4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            />

            {/* Lado direito */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
              {breakdown.perSide.map((p, i) => (
                <div
                  key={`r-${i}`}
                  style={{
                    width: p >= 15 ? '14px' : '11px',
                    height: `${getPlateHeightPx(p)}px`,
                    borderRadius: '4px',
                    backgroundColor: 'var(--text-primary)',
                    opacity: p >= 20 ? 1 : p >= 10 ? 0.82 : 0.62,
                  }}
                  title={`${p} kg`}
                />
              ))}
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
          <strong
            className="tabular-nums"
            style={{
              display: 'block',
              fontFamily: 'var(--font-display)',
              fontSize: '1rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
            }}
          >
            {breakdown.perSide.length > 0
              ? t('workout.active.plateCalcPerSide', {
                  plates: breakdown.perSide.map((p) => `${p}kg`).join(' + '),
                })
              : t('workout.active.plateCalcBarOnly', { bar: breakdown.barWeightKg })}
          </strong>
          <span
            className="tabular-nums"
            style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}
          >
            {t('workout.active.plateCalcTotalInfo', { total: breakdown.exactTotalKg })}
          </span>
        </div>

        {/* Carga alvo + Seletor de barra (segmented control) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
              }}
            >
              {t('workout.active.plateCalcTargetLabel')}
            </label>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              value={targetWeight}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => setTargetWeight(e.target.value)}
              aria-label={t('workout.active.plateCalcTargetLabel')}
              className="set-input"
            />
          </div>

          <div>
            <span
              style={{
                display: 'block',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
              }}
            >
              {t('workout.active.plateCalcBarLabel')}
            </span>
            <div className="segmented-control" style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {BAR_WEIGHTS.map((bw) => (
                <button
                  key={bw}
                  type="button"
                  onClick={() => setBarWeight(bw)}
                  className={`segmented-item ${barWeight === bw ? 'active' : ''}`}
                  style={{ minHeight: '36px', fontSize: '0.82rem', fontWeight: 700 }}
                >
                  {bw}kg
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-primary"
          style={{ width: '100%', minHeight: '46px' }}
        >
          {t('common.actions.close')}
        </button>
      </div>
    </div>
  );
};
