import React from 'react';
import type { RoutineDay, WorkoutSession, CardioIntensity } from '../types';
import { Timer, Check, ArrowLeft, Plus } from 'lucide-react';
import { ExerciseMuscleModal } from './ExerciseMuscleModal';
import { WorkoutMiniMuscleMap } from './WorkoutMiniMuscleMap';
import { AgonConfirmModal } from './AgonConfirmModal';
import { ActiveWorkoutExerciseCard } from './ActiveWorkoutExerciseCard';
import { ActiveWorkoutRestBar } from './ActiveWorkoutRestBar';
import { AgonStreakMascot } from './AgonStreakMascot';
import {
  AddSetTypeBottomSheet,
  ExerciseActionsModal,
  ExerciseNoteBottomSheet,
  ExercisePickerModal,
  ExerciseRestBottomSheet,
  FinishWorkoutModal,
  PlateCalculatorBottomSheet,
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
    addSetSheetTarget,
    setAddSetSheetTarget,
    restSheetTarget,
    setRestSheetTarget,
    noteSheetTarget,
    setNoteSheetTarget,
    plateCalcTarget,
    setPlateCalcTarget,
    exercisePickerState,
    setExercisePickerState,
    isUpdateRoutinePromptOpen,
    setIsUpdateRoutinePromptOpen,
    modalConfig,
    closeModal,
    previousRefs,
    previousNotes,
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
    effortFeedback,
    setEffortFeedback,
    activeMuscleExercise,
    closeMuscleModal,
    totalVolumeKg,
    totalSetsCount,
    completedSetsCount,
    progressPercent,
    cleanDayTitle,
    isCoachLocked,
    requestDiscardWorkout,
    handleOpenMuscleModal,
    stopRestTimer,
    adjustRestTime,
    getExerciseRestSeconds,
    updateExerciseRestSeconds,
    toggleExerciseCollapsed,
    toggleSetCompleted,
    updateSetWeight,
    updateSetReps,
    addExtraSet,
    addWarmupSet,
    removeSpecificSet,
    openAddExercisePicker,
    openReplaceExercisePicker,
    selectExerciseFromPicker,
    removeExercise,
    updateExerciseNote,
    openPlateCalculator,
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
          top: 'calc(58px + var(--safe-top))',
          zIndex: 45,
          backgroundColor: 'var(--bg-primary)',
          padding: '8px 0 14px',
          marginBottom: '16px',
          borderBottom: '1px solid var(--divider)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '10px',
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
              gap: '8px',
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: '1.05rem',
              color: 'var(--text-primary)',
            }}
          >
            <AgonStreakMascot mood="focus" size={28} />
            <Timer size={16} />
            <span>{formatWorkoutTimer(secondsElapsed)}</span>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '10px',
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.28rem',
                fontWeight: 800,
                color: 'var(--text-primary)',
                lineHeight: 1.2,
                marginBottom: '4px',
              }}
            >
              {getCatalogName(routineDay.id, cleanDayTitle)}
            </h1>
            <span
              className="tabular-nums"
              style={{
                fontSize: '0.82rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                display: 'block',
              }}
            >
              {exercises.length}{' '}
              {exercises.length === 1
                ? t('workout.exerciseSingular')
                : t('workout.exercisePlural')}{' '}
              ·{' '}
              {t('workout.active.setsProgress', {
                done: completedSetsCount,
                total: totalSetsCount,
              })}
            </span>
          </div>

          <WorkoutMiniMuscleMap exercises={exercises} />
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

      {/* 2. Botão de Adicionar Exercício no topo dos cards (oculto em fichas somente leitura do Personal) */}
      {!isCoachLocked && (
        <div style={{ marginBottom: '16px' }}>
          <button
            type="button"
            onClick={() => openAddExercisePicker()}
            className="btn-secondary"
            style={{
              width: '100%',
              padding: '15px 24px',
              fontSize: '0.96rem',
              fontWeight: 700,
              borderRadius: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <Plus size={20} strokeWidth={2.4} />
            <span>{t('workout.active.addExerciseTitle')}</span>
          </button>
        </div>
      )}

      {/* 3. Lista de Exercícios e Cardios */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {exercises.map((ex, exIdx) => (
          <ActiveWorkoutExerciseCard
            key={`${ex.exerciseId}-${exIdx}`}
            exercise={ex}
            exIdx={exIdx}
            isCollapsed={!!collapsedExercises[exIdx]}
            prevRef={previousRefs[ex.exerciseId]}
            previousNote={previousNotes[ex.exerciseId]}
            restSeconds={getExerciseRestSeconds(exIdx)}
            historicalPR={lookupHistoricalPR(historicalPRs, ex.exerciseId, ex.exerciseName)}
            onToggleCollapse={() => toggleExerciseCollapsed(exIdx)}
            onOpenMuscleModal={() => handleOpenMuscleModal(ex.exerciseId, ex.exerciseName)}
            onOpenRestSheet={() => setRestSheetTarget(exIdx)}
            onOpenNoteSheet={() => setNoteSheetTarget(exIdx)}
            onOpenExerciseMenu={() => setExerciseMenuTarget(exIdx)}
            onOpenSetMenu={(setIdx) => setSetMenuTarget({ exIdx, setIdx })}
            onUpdateWeight={(setIdx, weightKg) => updateSetWeight(exIdx, setIdx, weightKg)}
            onUpdateReps={(setIdx, reps) => updateSetReps(exIdx, setIdx, reps)}
            onToggleSetCompleted={(setIdx) => toggleSetCompleted(exIdx, setIdx)}
            onOpenAddSetSheet={() => setAddSetSheetTarget(exIdx)}
          />
        ))}

        {cardios.length > 0 && (
          <section style={{ padding: '4px 0 24px', borderBottom: '1px solid var(--divider)' }}>
            <span className="section-label" style={{ marginBottom: '14px' }}>
              {t('workout.active.cardioLabel')}
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {cardios.map((c, idx) => (
                <div
                  key={c.cardioId + idx}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}
                >
                  <strong
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.08rem',
                      fontWeight: 800,
                      lineHeight: 1.25,
                      color: c.completed ? 'var(--text-secondary)' : 'var(--text-primary)',
                      display: 'block'
                    }}
                  >
                    {getCatalogName(c.cardioId, c.name)}
                  </strong>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.35fr) 44px',
                      gap: '10px',
                      alignItems: 'center'
                    }}
                  >
                    {/* Duração (min) com unidade integrada */}
                    <div
                      style={{
                        height: '44px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--bg-input)',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '0 12px',
                        gap: '6px'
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
                        className="tabular-nums"
                        style={{
                          width: '100%',
                          minWidth: 0,
                          background: 'transparent',
                          border: 'none',
                          outline: 'none',
                          color: 'var(--text-primary)',
                          fontFamily: 'var(--font-display)',
                          fontSize: '0.98rem',
                          fontWeight: 700,
                          textAlign: 'center'
                        }}
                      />
                      <span
                        style={{
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          color: 'var(--text-muted)',
                          flexShrink: 0
                        }}
                      >
                        {t('workout.active.minutesShort')}
                      </span>
                    </div>

                    {/* Seletor de intensidade na mesma altura */}
                    <select
                      value={c.intensity}
                      onChange={(e) =>
                        updateCardioIntensity(idx, e.target.value as CardioIntensity)
                      }
                      style={{
                        width: '100%',
                        height: '44px',
                        borderRadius: '12px',
                        border: 'none',
                        backgroundColor: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        padding: '0 12px',
                        fontFamily: 'var(--font-body)',
                        fontSize: '0.88rem',
                        fontWeight: 700,
                        outline: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="leve">{t('common.cardioIntensity.leve')}</option>
                      <option value="moderado">{t('common.cardioIntensity.moderado')}</option>
                      <option value="intenso">{t('common.cardioIntensity.intenso')}</option>
                    </select>

                    {/* Botão de conclusão (Esmeralda semântico) */}
                    <button
                      type="button"
                      onClick={() => toggleCardioCompleted(idx)}
                      aria-label={getCatalogName(c.cardioId, c.name)}
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '12px',
                        border: 'none',
                        backgroundColor: c.completed
                          ? 'var(--accent-emerald)'
                          : 'var(--bg-input)',
                        color: c.completed ? '#FFFFFF' : 'var(--text-muted)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'background-color 0.15s ease, color 0.15s ease'
                      }}
                    >
                      <Check size={19} strokeWidth={2.6} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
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
          effortFeedback={effortFeedback}
          onBodyweightChange={setBodyweightInput}
          onNotesChange={setWorkoutNotes}
          onEffortFeedbackChange={setEffortFeedback}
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
          isCoachLocked={isCoachLocked}
          onOpenMuscles={() =>
            handleOpenMuscleModal(
              exercises[exerciseMenuTarget].exerciseId,
              exercises[exerciseMenuTarget].exerciseName
            )
          }
          onReplaceExercise={() => openReplaceExercisePicker(exerciseMenuTarget)}
          onAddExerciseBelow={() => openAddExercisePicker(exerciseMenuTarget)}
          onOpenPlateCalculator={() => openPlateCalculator(exerciseMenuTarget)}
          onRemoveExercise={() => removeExercise(exerciseMenuTarget)}
          onClose={() => setExerciseMenuTarget(null)}
        />
      )}

      {noteSheetTarget !== null && exercises[noteSheetTarget] && (
        <ExerciseNoteBottomSheet
          exercise={exercises[noteSheetTarget]}
          previousNote={previousNotes[exercises[noteSheetTarget].exerciseId]}
          onSave={(note) => updateExerciseNote(noteSheetTarget, note)}
          onClose={() => setNoteSheetTarget(null)}
        />
      )}

      {plateCalcTarget && exercises[plateCalcTarget.exIdx] && (
        <PlateCalculatorBottomSheet
          exercise={exercises[plateCalcTarget.exIdx]}
          initialWeightKg={plateCalcTarget.initialWeightKg}
          onClose={() => setPlateCalcTarget(null)}
        />
      )}

      {addSetSheetTarget !== null && exercises[addSetSheetTarget] && (
        <AddSetTypeBottomSheet
          exercise={exercises[addSetSheetTarget]}
          onSelectType={(setType) => addExtraSet(addSetSheetTarget, undefined, setType)}
          onClose={() => setAddSetSheetTarget(null)}
        />
      )}

      {restSheetTarget !== null && exercises[restSheetTarget] && (
        <ExerciseRestBottomSheet
          exercise={exercises[restSheetTarget]}
          currentSeconds={getExerciseRestSeconds(restSheetTarget)}
          onChangeSeconds={(sec) => updateExerciseRestSeconds(restSheetTarget, sec)}
          onClose={() => setRestSheetTarget(null)}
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
