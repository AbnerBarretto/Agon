import React from 'react';
import type { RoutineDay, WorkoutSession, CardioIntensity } from '../types';
import { Timer, Check, ArrowLeft, Plus } from 'lucide-react';
import { ExerciseMuscleModal } from './ExerciseMuscleModal';
import { AgonConfirmModal } from './AgonConfirmModal';
import { ActiveWorkoutExerciseCard } from './ActiveWorkoutExerciseCard';
import { ActiveWorkoutRestBar } from './ActiveWorkoutRestBar';
import {
  ExerciseActionsModal,
  ExercisePickerModal,
  FinishWorkoutModal,
  SetActionsModal,
  UpdateRoutinePromptModal,
} from './ActiveWorkoutModals';
import { useI18n } from '../i18n';
import { useActiveWorkoutViewModel } from '../hooks/useActiveWorkoutViewModel';
import { formatWorkoutTimer } from '../services/workoutEngine';
import { lookupHistoricalPR } from '../services/prEngine';

interface ActiveWorkoutViewProps {
  routineDay: RoutineDay;
  routineName: string;
  onFinish: (session: WorkoutSession) => void;
  onCancel: () => void;
}

export const ActiveWorkoutView: React.FC<ActiveWorkoutViewProps> = ({
  routineDay,
  routineName,
  onFinish,
  onCancel,
}) => {
  const { t, formatNumber, getCatalogName } = useI18n();
  const {
    secondsElapsed,
    restSecondsLeft,
    isRestRunning,
    collapsedExercises,
    setMenuTarget,
    setSetMenuTarget,
    exerciseMenuTarget,
    setExerciseMenuTarget,
    exercisePickerState,
    setExercisePickerState,
    isUpdateRoutinePromptOpen,
    setIsUpdateRoutinePromptOpen,
    modalConfig,
    closeModal,
    previousRefs,
    historicalPRs,
    sessionPRs,
    exercises,
    cardios,
    isFinishing,
    setIsFinishing,
    bodyweightInput,
    setBodyweightInput,
    workoutNotes,
    setWorkoutNotes,
    activeMuscleExercise,
    closeMuscleModal,
    totalVolumeKg,
    totalSetsCount,
    completedSetsCount,
    progressPercent,
    cleanDayTitle,
    requestDiscardWorkout,
    handleOpenMuscleModal,
    toggleManualRest,
    stopRestTimer,
    adjustRestTime,
    toggleExerciseCollapsed,
    toggleSetCompleted,
    updateSetWeight,
    updateSetReps,
    addExtraSet,
    addWarmupSet,
    removeSpecificSet,
    removeLastSet,
    openAddExercisePicker,
    openReplaceExercisePicker,
    selectExerciseFromPicker,
    removeExercise,
    toggleCardioCompleted,
    updateCardioIntensity,
    updateCardioDuration,
    handleOpenFinishModal,
    handleUpdateRoutineAndFinish,
    handleSkipRoutineUpdateAndFinish,
    handleConfirmFinish,
  } = useActiveWorkoutViewModel({
    routineDay,
    routineName,
    onFinish,
    onCancel,
  });

  return (
    <div style={{ paddingBottom: isRestRunning ? '110px' : '40px' }}>
      {/* 1. Barra Superior Fixa da Sessão */}
      <div
        style={{
          position: 'sticky',
          top: '0',
          zIndex: 40,
          backgroundColor: 'var(--bg-primary)',
          padding: '8px 0 16px',
          marginBottom: '20px',
          borderBottom: '1px solid var(--divider)',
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
          <button
            onClick={requestDiscardWorkout}
            className="btn-ghost"
            style={{ padding: '6px 8px', marginLeft: '-8px' }}
          >
            <ArrowLeft size={18} />
            <span>{t('workout.active.leave')}</span>
          </button>

          <div
            className="tabular-nums"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: '1.1rem',
              color: 'var(--text-primary)',
            }}
          >
            <Timer size={16} />
            <span>{formatWorkoutTimer(secondsElapsed)}</span>
          </div>

          <button
            type="button"
            onClick={toggleManualRest}
            className="btn-secondary"
            style={{ padding: '7px 12px', fontSize: '0.8rem', borderRadius: '999px' }}
          >
            {isRestRunning
              ? t('workout.active.restActiveLabel', { time: formatWorkoutTimer(restSecondsLeft) })
              : t('workout.active.restDefaultLabel')}
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '10px',
          }}
        >
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.35rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
              minWidth: 0,
            }}
          >
            {getCatalogName(routineDay.id, cleanDayTitle)}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => openAddExercisePicker()}
              className="btn-secondary"
              style={{
                padding: '6px 10px',
                fontSize: '0.76rem',
                borderRadius: '999px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <Plus size={14} strokeWidth={2.4} />
              <span>{t('workout.active.addExerciseBtn')}</span>
            </button>
            <span
              className="tabular-nums"
              style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}
            >
              {t('workout.active.setsProgress', {
                done: completedSetsCount,
                total: totalSetsCount,
              })}
            </span>
          </div>
        </div>

        <div
          style={{
            width: '100%',
            height: '4px',
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '999px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${progressPercent}%`,
              height: '100%',
              backgroundColor: 'var(--accent-primary)',
              transition: 'width 0.25s ease',
            }}
          />
        </div>
      </div>

      {/* 2. Lista de Exercícios e Cardios */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {exercises.map((ex, exIdx) => (
          <ActiveWorkoutExerciseCard
            key={`${ex.exerciseId}-${exIdx}`}
            exercise={ex}
            exIdx={exIdx}
            isCollapsed={!!collapsedExercises[exIdx]}
            prevRef={previousRefs[ex.exerciseId]}
            historicalPR={lookupHistoricalPR(historicalPRs, ex.exerciseId, ex.exerciseName)}
            onToggleCollapse={() => toggleExerciseCollapsed(exIdx)}
            onOpenMuscleModal={() => handleOpenMuscleModal(ex.exerciseId, ex.exerciseName)}
            onOpenExerciseMenu={() => setExerciseMenuTarget(exIdx)}
            onOpenSetMenu={(setIdx) => setSetMenuTarget({ exIdx, setIdx })}
            onUpdateWeight={(setIdx, weightKg) => updateSetWeight(exIdx, setIdx, weightKg)}
            onUpdateReps={(setIdx, reps) => updateSetReps(exIdx, setIdx, reps)}
            onToggleSetCompleted={(setIdx) => toggleSetCompleted(exIdx, setIdx)}
            onAddExtraSet={() => addExtraSet(exIdx)}
            onRemoveLastSet={() => removeLastSet(exIdx)}
          />
        ))}

        {cardios.length > 0 && (
          <div className="surface-block">
            <span className="section-label">{t('workout.active.cardioLabel')}</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {cardios.map((c, idx) => (
                <div
                  key={c.cardioId + idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '0.95rem', display: 'block' }}>
                      {getCatalogName(c.cardioId, c.name)}
                    </strong>
                    <div
                      style={{
                        display: 'flex',
                        gap: '8px',
                        marginTop: '6px',
                        alignItems: 'center',
                      }}
                    >
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={c.durationMinutes === 0 ? '' : c.durationMinutes}
                        placeholder="0"
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) =>
                          updateCardioDuration(
                            idx,
                            e.target.value === '' ? 0 : Math.max(0, parseInt(e.target.value, 10) || 0)
                          )
                        }
                        className="set-input"
                        style={{ width: '70px', padding: '6px' }}
                      />
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {t('workout.active.minutesShort')}
                      </span>
                      <select
                        value={c.intensity}
                        onChange={(e) =>
                          updateCardioIntensity(idx, e.target.value as CardioIntensity)
                        }
                        className="set-input"
                        style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem' }}
                      >
                        <option value="leve">{t('common.cardioIntensity.leve')}</option>
                        <option value="moderado">{t('common.cardioIntensity.moderado')}</option>
                        <option value="intenso">{t('common.cardioIntensity.intenso')}</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCardioCompleted(idx)}
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: c.completed
                        ? 'var(--accent-primary)'
                        : 'var(--bg-input)',
                      color: c.completed ? 'var(--accent-contrast)' : 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <Check size={18} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Botão Principal de Concluir Treino */}
      <div style={{ marginTop: '28px' }}>
        <button
          type="button"
          onClick={handleOpenFinishModal}
          className="btn-primary"
          style={{ padding: '17px 24px', fontSize: '1rem' }}
        >
          <Check size={20} strokeWidth={2.5} />
          <span>{t('workout.active.finishWorkout', { volume: formatNumber(totalVolumeKg) })}</span>
        </button>
      </div>

      {/* 4. Barra Flutuante de Descanso */}
      {isRestRunning && (
        <ActiveWorkoutRestBar
          restSecondsLeft={restSecondsLeft}
          onAdjustRestTime={adjustRestTime}
          onStopRestTimer={stopRestTimer}
        />
      )}

      {/* 5. Modais */}
      {isFinishing && (
        <FinishWorkoutModal
          routineDayId={routineDay.id}
          cleanDayTitle={cleanDayTitle}
          secondsElapsed={secondsElapsed}
          totalVolumeKg={totalVolumeKg}
          completedSetsCount={completedSetsCount}
          totalSetsCount={totalSetsCount}
          sessionPRs={sessionPRs}
          bodyweightInput={bodyweightInput}
          workoutNotes={workoutNotes}
          onBodyweightChange={setBodyweightInput}
          onNotesChange={setWorkoutNotes}
          onConfirm={handleConfirmFinish}
          onClose={() => setIsFinishing(false)}
        />
      )}

      {setMenuTarget && exercises[setMenuTarget.exIdx]?.sets[setMenuTarget.setIdx] && (
        <SetActionsModal
          exercise={exercises[setMenuTarget.exIdx]}
          setIndex={setMenuTarget.setIdx}
          onAddExtraSet={() => addExtraSet(setMenuTarget.exIdx, setMenuTarget.setIdx)}
          onAddWarmupSet={() => addWarmupSet(setMenuTarget.exIdx, setMenuTarget.setIdx)}
          onRemoveSet={() => removeSpecificSet(setMenuTarget.exIdx, setMenuTarget.setIdx)}
          onClose={() => setSetMenuTarget(null)}
        />
      )}

      {exerciseMenuTarget !== null && exercises[exerciseMenuTarget] && (
        <ExerciseActionsModal
          exercise={exercises[exerciseMenuTarget]}
          onReplaceExercise={() => openReplaceExercisePicker(exerciseMenuTarget)}
          onAddExerciseBelow={() => openAddExercisePicker(exerciseMenuTarget)}
          onRemoveExercise={() => removeExercise(exerciseMenuTarget)}
          onClose={() => setExerciseMenuTarget(null)}
        />
      )}

      {exercisePickerState && (
        <ExercisePickerModal
          mode={exercisePickerState.mode}
          onSelect={selectExerciseFromPicker}
          onClose={() => setExercisePickerState(null)}
        />
      )}

      {isUpdateRoutinePromptOpen && (
        <UpdateRoutinePromptModal
          onUpdateRoutine={handleUpdateRoutineAndFinish}
          onKeepOnlyThisSession={handleSkipRoutineUpdateAndFinish}
          onClose={() => setIsUpdateRoutinePromptOpen(false)}
        />
      )}

      {activeMuscleExercise && (
        <ExerciseMuscleModal exercise={activeMuscleExercise} onClose={closeMuscleModal} />
      )}

      <AgonConfirmModal modal={modalConfig} onClose={closeModal} />
    </div>
  );
};
