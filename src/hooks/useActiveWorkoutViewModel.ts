import { useState, useEffect, useRef } from 'react';
import type {
  RoutineDay,
  WorkoutSession,
  WorkoutExerciseLog,
  WorkoutCardioLog,
  WorkoutEffortFeedback,
  CardioIntensity,
  ExerciseDefinition,
  WorkoutSetType,
} from '../types';
import { AgonStorageService, formatDateKey } from '../services/storage';
import { isRoutineStructureLocked } from '../services/coachEngine';
import {
  applySessionExercisesToRoutineDay,
  buildExerciseLogFromDefinition,
  buildInitialCardioLogs,
  buildInitialExerciseLogs,
  calculateWarmupWeight,
  calculateWorkoutVolume,
  cleanRoutineDayTitle,
  hasRoutineExercisesChanged,
  renumberSets,
  type PreviousExerciseRef,
} from '../services/workoutEngine';
import {
  computeHistoricalPRs,
  detectSessionPRs,
  findBestPRSetIndex,
  lookupHistoricalPR,
  type ExercisePRRecord,
} from '../services/prEngine';
import SoundService from '../utils/audio';
import {
  cancelRestEndNotification,
  scheduleRestEndNotification,
  triggerNativeHaptic,
} from '../utils/nativeBridge';
import confetti from 'canvas-confetti';
import type { AgonModalState } from '../components/AgonConfirmModal';
import { useHistoryLayer } from '../utils/historyStack';
import { useI18n } from '../i18n';

interface UseActiveWorkoutParams {
  routineDay: RoutineDay;
  routineName: string;
  onFinish: (session: WorkoutSession) => void;
  onCancel: () => void;
}

export function useActiveWorkoutViewModel({
  routineDay,
  routineName,
  onFinish,
  onCancel,
}: UseActiveWorkoutParams) {
  const { t } = useI18n();
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const workoutStartedAtRef = useRef<number | null>(null);

  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(0);
  const [restTargetSeconds, setRestTargetSeconds] = useState<number>(60);
  const [isRestRunning, setIsRestRunning] = useState<boolean>(false);
  const restEndTimeRef = useRef<number | null>(null);
  const lastAlertedSecondRef = useRef<number | null>(null);

  const [collapsedExercises, setCollapsedExercises] = useState<Record<number, boolean>>({});
  const [setMenuTarget, setSetMenuTarget] = useState<{ exIdx: number; setIdx: number } | null>(null);
  const [exerciseMenuTarget, setExerciseMenuTarget] = useState<number | null>(null);
  const [addSetSheetTarget, setAddSetSheetTarget] = useState<number | null>(null);
  const [restSheetTarget, setRestSheetTarget] = useState<number | null>(null);
  const [noteSheetTarget, setNoteSheetTarget] = useState<number | null>(null);
  const [plateCalcTarget, setPlateCalcTarget] = useState<{
    exIdx: number;
    initialWeightKg: number;
  } | null>(null);
  const [exercisePickerState, setExercisePickerState] = useState<{
    mode: 'add' | 'replace';
    targetIdx?: number;
  } | null>(null);
  const [isUpdateRoutinePromptOpen, setIsUpdateRoutinePromptOpen] = useState(false);

  const [exerciseRestSeconds, setExerciseRestSeconds] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const cfg of routineDay.exercises) {
      map[cfg.exerciseId] = cfg.restSeconds ?? 60;
    }
    return map;
  });

  const [modalConfig, setModalConfig] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: '',
  });

  const [previousRefs, setPreviousRefs] = useState<Record<string, PreviousExerciseRef | null>>(() => {
    const map: Record<string, PreviousExerciseRef | null> = {};
    for (const cfg of routineDay.exercises) {
      const perf = AgonStorageService.getLastExercisePerformance(cfg.exerciseId);
      map[cfg.exerciseId] = perf
        ? { date: perf.date, bestWeightKg: perf.bestWeightKg, bestReps: perf.bestReps }
        : null;
    }
    return map;
  });

  const [previousNotes] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    const sessions = AgonStorageService.getWorkoutSessions();
    for (const s of sessions) {
      for (const ex of s.exercises) {
        if (ex.notes?.trim() && !map[ex.exerciseId]) {
          map[ex.exerciseId] = ex.notes.trim();
        }
      }
    }
    return map;
  });

  const [historicalPRs] = useState<Record<string, ExercisePRRecord>>(() =>
    computeHistoricalPRs(AgonStorageService.getWorkoutSessions())
  );

  const [exercises, setExercises] = useState<WorkoutExerciseLog[]>(() =>
    buildInitialExerciseLogs(
      routineDay,
      AgonStorageService.getAllExercises(),
      (id) => AgonStorageService.getLastExercisePerformance(id)
    )
  );

  const [cardios, setCardios] = useState<WorkoutCardioLog[]>(() =>
    buildInitialCardioLogs(routineDay)
  );

  const [isFinishing, setIsFinishing] = useState(false);
  const [bodyweightInput, setBodyweightInput] = useState<string>('');
  const [workoutNotes, setWorkoutNotes] = useState<string>('');
  const [effortFeedback, setEffortFeedback] = useState<WorkoutEffortFeedback | undefined>(undefined);
  const [activeMuscleExercise, setActiveMuscleExercise] = useState<ExerciseDefinition | null>(null);

  const requestDiscardWorkout = () => {
    setModalConfig({
      isOpen: true,
      type: 'danger',
      title: t('workout.active.discardTitle'),
      message: t('workout.active.discardMsg'),
      confirmText: t('workout.active.discardConfirm'),
      cancelText: t('workout.active.keepTraining'),
      onConfirm: onCancel,
    });
  };

  useHistoryLayer(true, requestDiscardWorkout, 'active-workout');
  useHistoryLayer(Boolean(setMenuTarget), () => setSetMenuTarget(null), 'set-actions-modal');
  useHistoryLayer(exerciseMenuTarget !== null, () => setExerciseMenuTarget(null), 'exercise-actions-modal');
  useHistoryLayer(addSetSheetTarget !== null, () => setAddSetSheetTarget(null), 'add-set-sheet');
  useHistoryLayer(restSheetTarget !== null, () => setRestSheetTarget(null), 'rest-sheet');
  useHistoryLayer(noteSheetTarget !== null, () => setNoteSheetTarget(null), 'note-sheet');
  useHistoryLayer(Boolean(plateCalcTarget), () => setPlateCalcTarget(null), 'plate-calc-sheet');
  useHistoryLayer(Boolean(exercisePickerState), () => setExercisePickerState(null), 'exercise-picker-modal');
  useHistoryLayer(isUpdateRoutinePromptOpen, () => setIsUpdateRoutinePromptOpen(false), 'update-routine-prompt-modal');
  useHistoryLayer(isFinishing, () => setIsFinishing(false), 'finish-workout-modal');

  const handleOpenMuscleModal = (exId: string, exName: string) => {
    const all = AgonStorageService.getAllExercises();
    const found = all.find(
      (e) => e.id === exId || e.name.toLowerCase() === exName.toLowerCase()
    );
    if (found) {
      setActiveMuscleExercise(found);
    } else {
      setActiveMuscleExercise({
        id: exId,
        name: exName,
        primaryMuscles: ['chest'],
        category: 'peito',
        defaultSets: 3,
        defaultReps: 10,
      });
    }
  };

  useEffect(() => {
    if (workoutStartedAtRef.current === null) {
      workoutStartedAtRef.current = Date.now();
    }
    const syncElapsed = () => {
      const startedAt = workoutStartedAtRef.current ?? Date.now();
      setSecondsElapsed(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    };
    const interval = setInterval(syncElapsed, 1000);
    document.addEventListener('visibilitychange', syncElapsed);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', syncElapsed);
    };
  }, []);

  useEffect(() => {
    return () => {
      void cancelRestEndNotification();
    };
  }, []);

  useEffect(() => {
    if (!isRestRunning) return;

    const syncRest = () => {
      const endAt = restEndTimeRef.current;
      if (!endAt) return;
      const remaining = Math.ceil((endAt - Date.now()) / 1000);
      if (remaining <= 0) {
        restEndTimeRef.current = null;
        lastAlertedSecondRef.current = null;
        setRestSecondsLeft(0);
        setIsRestRunning(false);
        SoundService.playFinishAlert();
        void triggerNativeHaptic('success');
        void cancelRestEndNotification();
        return;
      }

      setRestSecondsLeft(remaining);
      if (remaining <= 3 && lastAlertedSecondRef.current !== remaining) {
        lastAlertedSecondRef.current = remaining;
        SoundService.playTick();
      }
    };

    const timer = setInterval(syncRest, 500);
    document.addEventListener('visibilitychange', syncRest);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', syncRest);
    };
  }, [isRestRunning]);

  const getExerciseRestSeconds = (exIndex: number): number => {
    const ex = exercises[exIndex];
    if (!ex) return 60;
    if (exerciseRestSeconds[ex.exerciseId] !== undefined) {
      return exerciseRestSeconds[ex.exerciseId];
    }
    return routineDay.exercises[exIndex]?.restSeconds ?? 60;
  };

  const updateExerciseRestSeconds = (exIndex: number, seconds: number) => {
    const ex = exercises[exIndex];
    if (!ex) return;
    const clamped = Math.max(0, Math.min(600, seconds));
    setExerciseRestSeconds((prev) => ({ ...prev, [ex.exerciseId]: clamped }));
  };

  const startAutoRestTimer = (exIndex: number) => {
    const duration = getExerciseRestSeconds(exIndex);
    if (duration <= 0) return;
    const exName = exercises[exIndex]?.exerciseName;
    restEndTimeRef.current = Date.now() + duration * 1000;
    lastAlertedSecondRef.current = null;
    setRestTargetSeconds(duration);
    setRestSecondsLeft(duration);
    setIsRestRunning(true);
    void scheduleRestEndNotification(duration, exName);
  };

  const stopRestTimer = () => {
    restEndTimeRef.current = null;
    lastAlertedSecondRef.current = null;
    setIsRestRunning(false);
    setRestSecondsLeft(0);
    void cancelRestEndNotification();
  };

  const toggleManualRest = () => {
    if (isRestRunning) {
      stopRestTimer();
    } else {
      restEndTimeRef.current = Date.now() + restTargetSeconds * 1000;
      lastAlertedSecondRef.current = null;
      setRestSecondsLeft(restTargetSeconds);
      setIsRestRunning(true);
      void scheduleRestEndNotification(restTargetSeconds);
    }
  };

  const adjustRestTime = (deltaSeconds: number) => {
    const currentRemaining = restEndTimeRef.current
      ? Math.max(0, Math.ceil((restEndTimeRef.current - Date.now()) / 1000))
      : restSecondsLeft;
    const next = Math.max(0, currentRemaining + deltaSeconds);
    if (next === 0) {
      stopRestTimer();
      return;
    }
    restEndTimeRef.current = Date.now() + next * 1000;
    setRestSecondsLeft(next);
    void scheduleRestEndNotification(next);
  };

  const toggleExerciseCollapsed = (exIdx: number) => {
    setCollapsedExercises((c) => ({ ...c, [exIdx]: !c[exIdx] }));
  };

  const toggleSetCompleted = (exIndex: number, setIndex: number) => {
    setExercises((prev) => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      const sets = [...ex.sets];
      const nextCompleted = !sets[setIndex].completed;
      sets[setIndex] = { ...sets[setIndex], completed: nextCompleted };
      ex.sets = sets;
      copy[exIndex] = ex;

      if (nextCompleted) {
        const baseline = lookupHistoricalPR(historicalPRs, ex.exerciseId, ex.exerciseName);
        const bestPRIdx = findBestPRSetIndex(sets, baseline);
        if (bestPRIdx === setIndex) {
          void triggerNativeHaptic('success');
          try {
            confetti({
              particleCount: 35,
              spread: 50,
              origin: { y: 0.7 },
              colors: ['#F59E0B', '#FBBF24', '#10B981'],
            });
          } catch {
            // ignore
          }
        } else {
          void triggerNativeHaptic('light');
        }
        startAutoRestTimer(exIndex);
        if (sets.every((s) => s.completed)) {
          setCollapsedExercises((c) => ({ ...c, [exIndex]: true }));
        }
      }
      return copy;
    });
  };

  const updateSetWeight = (exIndex: number, setIndex: number, val: number) => {
    setExercises((prev) => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      const sets = [...ex.sets];
      sets[setIndex] = { ...sets[setIndex], weightKg: val };
      ex.sets = sets;
      copy[exIndex] = ex;
      return copy;
    });
  };

  const updateSetReps = (exIndex: number, setIndex: number, val: number) => {
    setExercises((prev) => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      const sets = [...ex.sets];
      sets[setIndex] = { ...sets[setIndex], reps: val };
      ex.sets = sets;
      copy[exIndex] = ex;
      return copy;
    });
  };

  const addExtraSet = (
    exIndex: number,
    afterSetIndex?: number,
    setType: WorkoutSetType = 'normal'
  ) => {
    if (setType === 'warmup') {
      addWarmupSet(exIndex, afterSetIndex);
      return;
    }
    setExercises((prev) => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      const refIdx = afterSetIndex !== undefined ? afterSetIndex : ex.sets.length - 1;
      const refSet = ex.sets[refIdx] || ex.sets[ex.sets.length - 1];
      const newSet = {
        setNumber: ex.sets.length + 1,
        reps: refSet ? refSet.reps : 10,
        weightKg: refSet ? refSet.weightKg : 20,
        completed: false,
        isWarmup: false,
        setType,
      };
      const nextSets = [...ex.sets];
      if (afterSetIndex !== undefined) {
        nextSets.splice(afterSetIndex + 1, 0, newSet);
      } else {
        nextSets.push(newSet);
      }
      ex.sets = renumberSets(nextSets);
      copy[exIndex] = ex;
      return copy;
    });
    setCollapsedExercises((c) => ({ ...c, [exIndex]: false }));
  };

  const addWarmupSet = (exIndex: number, atSetIndex?: number) => {
    setExercises((prev) => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      const refSet = (atSetIndex !== undefined ? ex.sets[atSetIndex] : ex.sets[0]) || ex.sets[0];
      const warmupSet = {
        setNumber: 0,
        reps: refSet ? Math.max(8, refSet.reps) : 12,
        weightKg: calculateWarmupWeight(refSet?.weightKg),
        completed: false,
        isWarmup: true,
      };
      const nextSets = [...ex.sets];
      const insertIdx = atSetIndex !== undefined ? atSetIndex : 0;
      nextSets.splice(insertIdx, 0, warmupSet);
      ex.sets = renumberSets(nextSets);
      copy[exIndex] = ex;
      return copy;
    });
    setCollapsedExercises((c) => ({ ...c, [exIndex]: false }));
  };

  const removeSpecificSet = (exIndex: number, setIndex: number) => {
    setExercises((prev) => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      if (ex.sets.length <= 1) return prev;
      ex.sets = renumberSets(ex.sets.filter((_, idx) => idx !== setIndex));
      copy[exIndex] = ex;
      return copy;
    });
  };

  const removeLastSet = (exIndex: number) => {
    setExercises((prev) => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      if (ex.sets.length <= 1) return prev;
      ex.sets = renumberSets(ex.sets.slice(0, -1));
      copy[exIndex] = ex;
      return copy;
    });
  };

  const openAddExercisePicker = (afterIdx?: number) => {
    setExerciseMenuTarget(null);
    setExercisePickerState({ mode: 'add', targetIdx: afterIdx });
  };

  const openReplaceExercisePicker = (exIdx: number) => {
    setExerciseMenuTarget(null);
    setExercisePickerState({ mode: 'replace', targetIdx: exIdx });
  };

  const selectExerciseFromPicker = (def: ExerciseDefinition) => {
    if (!exercisePickerState) return;
    const lastPerf = AgonStorageService.getLastExercisePerformance(def.id);
    const newLog = buildExerciseLogFromDefinition(def, lastPerf);

    setPreviousRefs((prev) => ({
      ...prev,
      [def.id]: lastPerf
        ? { date: lastPerf.date, bestWeightKg: lastPerf.bestWeightKg, bestReps: lastPerf.bestReps }
        : null,
    }));

    if (exercisePickerState.mode === 'replace' && exercisePickerState.targetIdx !== undefined) {
      const targetIdx = exercisePickerState.targetIdx;
      setExercises((prev) => {
        const copy = [...prev];
        copy[targetIdx] = newLog;
        return copy;
      });
      setCollapsedExercises((c) => ({ ...c, [targetIdx]: false }));
    } else {
      const insertAfter = exercisePickerState.targetIdx;
      setExercises((prev) => {
        const copy = [...prev];
        if (insertAfter !== undefined && insertAfter >= 0 && insertAfter < copy.length) {
          copy.splice(insertAfter + 1, 0, newLog);
        } else {
          copy.push(newLog);
        }
        return copy;
      });
    }

    setExercisePickerState(null);
  };

  const removeExercise = (exIndex: number) => {
    setExercises((prev) => prev.filter((_, idx) => idx !== exIndex));
    setCollapsedExercises({});
    setExerciseMenuTarget(null);
  };

  const updateExerciseNote = (exIndex: number, note: string) => {
    setExercises((prev) => {
      const copy = [...prev];
      if (!copy[exIndex]) return prev;
      copy[exIndex] = { ...copy[exIndex], notes: note.trim() ? note : undefined };
      return copy;
    });
  };

  const openPlateCalculator = (exIndex: number) => {
    const ex = exercises[exIndex];
    const topWeight = ex?.sets.reduce((max, s) => Math.max(max, s.weightKg), 0) || 60;
    setExerciseMenuTarget(null);
    setPlateCalcTarget({ exIdx: exIndex, initialWeightKg: topWeight });
  };

  const toggleCardioCompleted = (index: number) => {
    setCardios((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], completed: !copy[index].completed };
      return copy;
    });
  };

  const updateCardioIntensity = (index: number, intensity: CardioIntensity) => {
    setCardios((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], intensity };
      return copy;
    });
  };

  const updateCardioDuration = (index: number, durationMinutes: number) => {
    setCardios((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], durationMinutes };
      return copy;
    });
  };

  const totalVolumeKg = calculateWorkoutVolume(exercises);
  const sessionPRs = detectSessionPRs(exercises, historicalPRs);
  const totalSetsCount = exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const completedSetsCount = exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
    0
  );
  const progressPercent = totalSetsCount > 0 ? (completedSetsCount / totalSetsCount) * 100 : 0;
  const cleanDayTitle = cleanRoutineDayTitle(routineDay.name);

  const ownerRoutine =
    AgonStorageService.getRoutines().find((r) => r.days.some((d) => d.id === routineDay.id)) ||
    AgonStorageService.getActiveRoutine();
  const isCoachLocked = isRoutineStructureLocked(ownerRoutine);
  const hasRoutineChanges = !isCoachLocked && hasRoutineExercisesChanged(routineDay, exercises);

  const openFinishSummaryWithConfetti = () => {
    setIsFinishing(true);
    try {
      confetti({
        particleCount: 60,
        spread: 55,
        origin: { y: 0.65 },
        colors: ['#09090B', '#10B981', '#71717A'],
      });
    } catch {
      // ignore
    }
  };

  const handleOpenFinishModal = () => {
    if (hasRoutineChanges) {
      setIsUpdateRoutinePromptOpen(true);
      return;
    }
    openFinishSummaryWithConfetti();
  };

  const handleUpdateRoutineAndFinish = () => {
    const targetRoutine =
      AgonStorageService.getRoutines().find((r) => r.days.some((d) => d.id === routineDay.id)) ||
      AgonStorageService.getActiveRoutine();
    if (targetRoutine) {
      const updatedDays = targetRoutine.days.map((d) =>
        d.id === routineDay.id
          ? applySessionExercisesToRoutineDay(d, exercises, exerciseRestSeconds)
          : d
      );
      AgonStorageService.saveRoutine({ ...targetRoutine, days: updatedDays });
    }
    setIsUpdateRoutinePromptOpen(false);
    openFinishSummaryWithConfetti();
  };

  const handleSkipRoutineUpdateAndFinish = () => {
    setIsUpdateRoutinePromptOpen(false);
    openFinishSummaryWithConfetti();
  };

  const handleConfirmFinish = () => {
    const user = AgonStorageService.getCurrentUser();
    const bw = parseFloat(bodyweightInput.replace(',', '.'));

    const session: WorkoutSession = {
      id: 'session_' + Date.now(),
      userId: user?.id || 'anon',
      routineId: routineDay.id,
      routineDayId: routineDay.id,
      routineName,
      dayName: routineDay.name,
      date: formatDateKey(),
      startTime: new Date(Date.now() - secondsElapsed * 1000).toISOString(),
      endTime: new Date().toISOString(),
      durationSeconds: secondsElapsed,
      exercises,
      cardios,
      totalVolumeKg,
      userBodyweightKg: !isNaN(bw) && bw > 0 ? bw : undefined,
      effortFeedback,
      notes: workoutNotes,
    };

    AgonStorageService.saveWorkoutSession(session);
    onFinish(session);
  };

  return {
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
    closeModal: () => setModalConfig((prev) => ({ ...prev, isOpen: false })),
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
    closeMuscleModal: () => setActiveMuscleExercise(null),
    totalVolumeKg,
    totalSetsCount,
    completedSetsCount,
    progressPercent,
    cleanDayTitle,
    isCoachLocked,
    requestDiscardWorkout,
    handleOpenMuscleModal,
    toggleManualRest,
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
    removeLastSet,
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
  };
}
