import React, { useState, useEffect } from 'react';
import type { RoutineDay, WorkoutSession, WorkoutExerciseLog, WorkoutCardioLog, CardioIntensity, ExerciseDefinition } from '../types';
import { AgonStorageService, formatDateKey } from '../services/storage';
import SoundService from '../utils/audio';
import { 
  Timer, 
  Check, 
  Plus, 
  ArrowLeft,
  Activity,
  ChevronDown,
  ChevronUp,
  X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ExerciseMuscleModal } from './ExerciseMuscleModal';
import { AgonConfirmModal, type AgonModalState } from './AgonConfirmModal';

interface ActiveWorkoutViewProps {
  routineDay: RoutineDay;
  routineName: string;
  onFinish: (session: WorkoutSession) => void;
  onCancel: () => void;
}

interface PreviousExerciseRef {
  date: string;
  bestWeightKg: number;
  bestReps: number;
}

export const ActiveWorkoutView: React.FC<ActiveWorkoutViewProps> = ({
  routineDay,
  routineName,
  onFinish,
  onCancel
}) => {
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  // Barra Flutuante Automática de Descanso
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(0);
  const [restTargetSeconds, setRestTargetSeconds] = useState<number>(60);
  const [isRestRunning, setIsRestRunning] = useState<boolean>(false);

  // Controle de exercícios colapsados (quando todas as séries terminam, colapsa automaticamente)
  const [collapsedExercises, setCollapsedExercises] = useState<Record<number, boolean>>({});

  const [modalConfig, setModalConfig] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  const catalog = AgonStorageService.getAllExercises();

  // Memória da última carga de cada exercício
  const [previousRefs] = useState<Record<string, PreviousExerciseRef | null>>(() => {
    const map: Record<string, PreviousExerciseRef | null> = {};
    for (const cfg of routineDay.exercises) {
      const perf = AgonStorageService.getLastExercisePerformance(cfg.exerciseId);
      map[cfg.exerciseId] = perf
        ? { date: perf.date, bestWeightKg: perf.bestWeightKg, bestReps: perf.bestReps }
        : null;
    }
    return map;
  });

  // Inicializar exercícios preenchendo automaticamente com a última sessão realizada
  const [exercises, setExercises] = useState<WorkoutExerciseLog[]>(() => {
    return routineDay.exercises.map(cfg => {
      const def = catalog.find(e => e.id === cfg.exerciseId);
      const lastPerf = AgonStorageService.getLastExercisePerformance(cfg.exerciseId);
      const targetSetsCount = cfg.targetSets || 3;

      const sets = Array.from({ length: targetSetsCount }, (_, i) => {
        const prevSet = lastPerf?.sets[i] || lastPerf?.sets[lastPerf.sets.length - 1];
        return {
          setNumber: i + 1,
          reps: prevSet ? prevSet.reps : (cfg.targetReps || 10),
          weightKg: prevSet ? prevSet.weightKg : (cfg.targetWeightKg ?? 20),
          completed: false
        };
      });

      return {
        exerciseId: cfg.exerciseId,
        exerciseName: exName,
        primaryMuscles: def?.primaryMuscles || ['chest'],
        restSeconds: cfg.restSeconds || 60,
        sets
      };
    });
  });

  const [cardios, setCardios] = useState<WorkoutCardioLog[]>(() => {
    return routineDay.cardios.map(c => ({
      cardioId: c.cardioId,
      name: c.name,
      durationMinutes: c.durationMinutes || 15,
      intensity: c.intensity || 'moderado',
      completed: false
    }));
  });

  const [isFinishing, setIsFinishing] = useState(false);
  const [bodyweightInput, setBodyweightInput] = useState<string>('');
  const [workoutNotes, setWorkoutNotes] = useState<string>('');
  const [activeMuscleExercise, setActiveMuscleExercise] = useState<ExerciseDefinition | null>(null);

  const handleOpenMuscleModal = (exId: string, exName: string) => {
    const all = AgonStorageService.getAllExercises();
    const found = all.find(e => e.id === exId || e.name.toLowerCase() === exName.toLowerCase());
    if (found) {
      setActiveMuscleExercise(found);
    } else {
      setActiveMuscleExercise({
        id: exId,
        name: exName,
        primaryMuscles: ['chest'],
        category: 'peito',
        defaultSets: 3,
        defaultReps: 10
      });
    }
  };

  // Cronômetro geral da sessão
  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsElapsed(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Cronômetro regressivo automático de descanso
  useEffect(() => {
    if (!isRestRunning) return;

    const timer = setInterval(() => {
      setRestSecondsLeft(prev => {
        if (prev <= 1) {
          setIsRestRunning(false);
          SoundService.playFinishAlert();
          return 0;
        }
        if (prev <= 4) {
          SoundService.playTick();
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRestRunning]);

  const startAutoRestTimer = (exIndex: number) => {
    const cfg = routineDay.exercises[exIndex];
    const duration = cfg?.restSeconds || 60;
    setRestTargetSeconds(duration);
    setRestSecondsLeft(duration);
    setIsRestRunning(true);
  };

  const adjustRestTime = (deltaSeconds: number) => {
    setRestSecondsLeft(prev => {
      const next = Math.max(0, prev + deltaSeconds);
      if (next === 0) setIsRestRunning(false);
      return next;
    });
  };

  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const toggleSetCompleted = (exIndex: number, setIndex: number) => {
    setExercises(prev => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      const sets = [...ex.sets];
      const nextCompleted = !sets[setIndex].completed;
      sets[setIndex] = { ...sets[setIndex], completed: nextCompleted };
      ex.sets = sets;
      copy[exIndex] = ex;

      if (nextCompleted) {
        startAutoRestTimer(exIndex);
        // Se todas as séries deste exercício foram concluídas, colapsa suavemente para focar no próximo
        const allDone = sets.every(s => s.completed);
        if (allDone) {
          setCollapsedExercises(c => ({ ...c, [exIndex]: true }));
        }
      }
      return copy;
    });
  };

  const updateSetWeight = (exIndex: number, setIndex: number, rawVal: string) => {
    setExercises(prev => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      const sets = [...ex.sets];
      const val = rawVal.trim() === '' ? null : parseFloat(rawVal);
      sets[setIndex] = { ...sets[setIndex], weightKg: isNaN(val as any) ? null : val };
      ex.sets = sets;
      copy[exIndex] = ex;
      return copy;
    });
  };

  const updateSetReps = (exIndex: number, setIndex: number, rawVal: string) => {
    setExercises(prev => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      const sets = [...ex.sets];
      const val = rawVal.trim() === '' ? null : parseInt(rawVal);
      sets[setIndex] = { ...sets[setIndex], reps: isNaN(val as any) ? null : val };
      ex.sets = sets;
      copy[exIndex] = ex;
      return copy;
    });
  };

  const addExtraSet = (exIndex: number) => {
    setExercises(prev => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      const lastSet = ex.sets[ex.sets.length - 1];
      const newPlaceholderWeight = lastSet ? (lastSet.weightKg !== null && lastSet.weightKg !== undefined ? lastSet.weightKg : lastSet.placeholderWeight) : 0;
      const newPlaceholderReps = lastSet ? (lastSet.reps !== null && lastSet.reps !== undefined ? lastSet.reps : lastSet.placeholderReps) : 0;

      ex.sets = [
        ...ex.sets,
        {
          setNumber: ex.sets.length + 1,
          weightKg: null,
          reps: null,
          placeholderWeight: newPlaceholderWeight,
          placeholderReps: newPlaceholderReps,
          completed: false
        }
      ];
      copy[exIndex] = ex;
      return copy;
    });
    setCollapsedExercises(c => ({ ...c, [exIndex]: false }));
  };

  const removeLastSet = (exIndex: number) => {
    setExercises(prev => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      if (ex.sets.length <= 1) return prev;
      ex.sets = ex.sets.slice(0, -1);
      copy[exIndex] = ex;
      return copy;
    });
  };

  const toggleCardioCompleted = (index: number) => {
    setCardios(prev => {
      const copy = [...prev];
      const current = copy[index];
      const willBeCompleted = !current.completed;

      let newDuration = current.durationMinutes;
      let newDistance = current.distanceKm;

      if (willBeCompleted) {
        if (newDuration === null || newDuration === undefined) {
          newDuration = current.placeholderMinutes;
        }
        if (newDistance === null || newDistance === undefined) {
          newDistance = current.placeholderDistanceKm;
        }

        AgonStorageService.recordCardioPerformance(
          current.cardioId,
          newDuration,
          newDistance
        );
      }

      copy[index] = {
        ...current,
        durationMinutes: newDuration,
        distanceKm: newDistance,
        completed: willBeCompleted
      };
      return copy;
    });
  };

  const updateCardioIntensity = (index: number, intensity: CardioIntensity) => {
    setCardios(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], intensity };
      return copy;
    });
  };

  const updateCardioDuration = (index: number, rawVal: string) => {
    setCardios(prev => {
      const copy = [...prev];
      const val = rawVal.trim() === '' ? null : parseInt(rawVal);
      copy[index] = { ...copy[index], durationMinutes: isNaN(val as any) ? null : val };
      return copy;
    });
  };

  const calculateTotalVolume = (): number => {
    return exercises.reduce((totalEx, ex) => {
      const exVolume = ex.sets
        .filter(s => s.completed)
        .reduce((sum, s) => {
          const w = s.weightKg !== null && s.weightKg !== undefined ? s.weightKg : s.placeholderWeight;
          const r = s.reps !== null && s.reps !== undefined ? s.reps : s.placeholderReps;
          return sum + (w * r);
        }, 0);
      return totalEx + exVolume;
    }, 0);
  };

  const totalSetsCount = exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const completedSetsCount = exercises.reduce((acc, ex) => acc + ex.sets.filter(s => s.completed).length, 0);
  const totalCardiosCount = cardios.length;
  const completedCardiosCount = cardios.filter(c => c.completed).length;

  const totalWorkoutItems = totalSetsCount + totalCardiosCount;
  const completedWorkoutItems = completedSetsCount + completedCardiosCount;
  const progressPercent = totalWorkoutItems > 0 ? (completedWorkoutItems / totalWorkoutItems) * 100 : 0;

  const handleOpenFinishModal = () => {
    setIsFinishing(true);
    try {
      confetti({
        particleCount: 60,
        spread: 55,
        origin: { y: 0.65 },
        colors: ['#09090B', '#10B981', '#71717A']
      });
    } catch {
      // ignore
    }
  };

  const handleConfirmFinish = () => {
    const user = AgonStorageService.getCurrentUser();
    const totalVolumeKg = calculateTotalVolume();
    const bw = parseFloat(bodyweightInput.replace(',', '.'));

    const cleanedExercises: WorkoutExerciseLog[] = exercises.map(ex => ({
      exerciseId: ex.exerciseId,
      exerciseName: ex.exerciseName,
      primaryMuscles: ex.primaryMuscles || ['chest'],
      sets: ex.sets.map(s => ({
        setNumber: s.setNumber,
        weightKg: s.weightKg !== null && s.weightKg !== undefined ? s.weightKg : s.placeholderWeight,
        reps: s.reps !== null && s.reps !== undefined ? s.reps : s.placeholderReps,
        completed: s.completed,
        rpe: s.rpe
      }))
    }));

    const cleanedCardios: WorkoutCardioLog[] = cardios.map(c => ({
      cardioId: c.cardioId,
      name: c.name,
      durationMinutes: c.durationMinutes !== null && c.durationMinutes !== undefined ? c.durationMinutes : c.placeholderMinutes,
      distanceKm: c.distanceKm !== null && c.distanceKm !== undefined ? c.distanceKm : c.placeholderDistanceKm,
      intensity: c.intensity,
      completed: c.completed
    }));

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
      exercises: cleanedExercises,
      cardios: cleanedCardios,
      totalVolumeKg,
      userBodyweightKg: !isNaN(bw) && bw > 0 ? bw : undefined,
      notes: workoutNotes
    };

    AgonStorageService.saveWorkoutSession(session);
    SupabaseSyncService.pushWorkoutSession(session);
    if (session.userBodyweightKg && session.userBodyweightKg > 0) {
      SupabaseSyncService.pushBodyweight(session.userBodyweightKg, session.date);
    }
    onFinish(session);
  };

  const cleanDayTitle = routineDay.name.replace(/^Treino\s+[A-Za-z0-9]+\s*[-:]\s*/i, '').trim() || routineDay.name;

  // Identificar o índice do primeiro exercício ainda incompleto para destaque sutil
  const activeFocusIndex = exercises.findIndex(ex => ex.sets.some(s => !s.completed));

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
          borderBottom: '1px solid var(--divider)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <button
            onClick={() => {
              setModalConfig({
                isOpen: true,
                type: 'danger',
                title: 'Descartar treino?',
                message: 'As séries marcadas nesta sessão não serão salvas.',
                confirmText: 'Descartar sessão',
                cancelText: 'Continuar treinando',
                onConfirm: onCancel
              });
            }}
            className="btn-ghost"
            style={{ padding: '6px 8px', marginLeft: '-8px' }}
          >
            <ArrowLeft size={18} />
            <span>Sair</span>
          </button>

          {/* Cronômetro Geral Tabular */}
          <div className="tabular-nums" style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: '1.1rem',
            color: 'var(--text-primary)'
          }}>
            <Timer size={16} />
            <span>{formatTimer(secondsElapsed)}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (isRestRunning) {
                setIsRestRunning(false);
              } else {
                setRestSecondsLeft(restTargetSeconds);
                setIsRestRunning(true);
              }
            }}
            className="btn-secondary"
            style={{ padding: '7px 12px', fontSize: '0.8rem', borderRadius: '999px' }}
          >
            {isRestRunning ? `Descanso ${formatTimer(restSecondsLeft)}` : 'Descanso 60s'}
          </button>
        </div>

        {/* Título e Barra de Progresso Minimalista */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {cleanDayTitle}
          </h1>
          <span className="tabular-nums" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {completedSetsCount}/{totalSetsCount} séries
          </span>
        </div>

        <div style={{ width: '100%', height: '4px', backgroundColor: 'var(--bg-surface)', borderRadius: '999px', overflow: 'hidden' }}>
          <div 
            style={{ 
              width: `${progressPercent}%`, 
              height: '100%', 
              backgroundColor: 'var(--accent-primary)', 
              transition: 'width 0.25s ease'
            }} 
          />
        </div>
      </div>

      {/* 2. Lista Inteligente de Exercícios */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {exercises.map((ex, exIdx) => {
          const doneCount = ex.sets.filter(s => s.completed).length;
          const allSetsDone = doneCount === ex.sets.length && ex.sets.length > 0;
          const isCollapsed = !!collapsedExercises[exIdx];
          const isFocused = exIdx === activeFocusIndex;
          const prevRef = previousRefs[ex.exerciseId];

          return (
            <div 
              key={ex.exerciseId + '-' + exIdx} 
              className="surface-block"
              style={{
                padding: isCollapsed ? '14px 18px' : '18px',
                opacity: allSetsDone && isCollapsed ? 0.72 : 1,
                outline: isFocused && !isCollapsed ? '1.5px solid var(--text-primary)' : 'none',
                transition: 'all 0.2s ease'
              }}
            >
              {/* Cabeçalho do Exercício */}
              <div 
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer'
                }}
                onClick={() => setCollapsedExercises(c => ({ ...c, [exIdx]: !c[exIdx] }))}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="tabular-nums" style={{
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: allSetsDone ? 'var(--accent-emerald)' : 'var(--text-muted)'
                    }}>
                      {allSetsDone ? '✓' : `0${exIdx + 1}`}
                    </span>
                    <h3 style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.05rem',
                      fontWeight: 800,
                      color: 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {ex.exerciseName}
                    </h3>
                  </div>

                  {/* Memória da Última Carga */}
                  {!isCollapsed && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '3px' }}>
                      <span className="tabular-nums" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        {prevRef
                          ? `Última sessão: ${prevRef.bestWeightKg} kg × ${prevRef.bestReps} reps`
                          : 'Primeira vez registrando este exercício'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenMuscleModal(ex.exerciseId, ex.exerciseName);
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
                          cursor: 'pointer'
                        }}
                      >
                        <Activity size={12} />
                        <span>Músculos</span>
                      </button>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <span className="tabular-nums" style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: allSetsDone ? 'var(--accent-emerald)' : 'var(--text-secondary)'
                  }}>
                    {doneCount}/{ex.sets.length}
                  </span>
                  {isCollapsed ? <ChevronDown size={18} color="var(--text-muted)" /> : <ChevronUp size={18} color="var(--text-muted)" />}
                </div>
              </div>

              {/* Tabela de Séries (Visível quando expandido) */}
              {!isCollapsed && (
                <div style={{ marginTop: '16px' }}>
                  <div className="set-table-header">
                    <span>SÉRIE</span>
                    <span>KG</span>
                    <span>REPS</span>
                    <span>FEITO</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {ex.sets.map((s, sIdx) => (
                      <div
                        key={s.setNumber}
                        className={`set-table-row ${s.completed ? 'completed' : ''}`}
                      >
                        <span className="tabular-nums" style={{
                          fontFamily: 'var(--font-display)',
                          fontWeight: 700,
                          fontSize: '0.88rem',
                          color: s.completed ? 'var(--accent-emerald)' : 'var(--text-muted)',
                          textAlign: 'center'
                        }}>
                          {s.setNumber}
                        </span>

                        <input
                          type="number"
                          inputMode="decimal"
                          value={s.weightKg}
                          onChange={(e) => updateSetWeight(exIdx, sIdx, parseFloat(e.target.value) || 0)}
                          className="set-input"
                          aria-label={`Carga da série ${s.setNumber}`}
                        />

                        <input
                          type="number"
                          inputMode="numeric"
                          value={s.reps}
                          onChange={(e) => updateSetReps(exIdx, sIdx, parseInt(e.target.value) || 0)}
                          className="set-input"
                          aria-label={`Repetições da série ${s.setNumber}`}
                        />

                        <button
                          type="button"
                          onClick={() => toggleSetCompleted(exIdx, sIdx)}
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
                            transition: 'all 0.15s ease'
                          }}
                          aria-label={`Marcar série ${s.setNumber} como concluída`}
                        >
                          <Check size={18} strokeWidth={2.6} />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Ações rápidas de série (+ Série / - Série) */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--divider)' }}>
                    <button
                      type="button"
                      onClick={() => addExtraSet(exIdx)}
                      className="btn-ghost"
                      style={{ fontSize: '0.8rem', padding: '6px 10px' }}
                    >
                      <Plus size={14} />
                      <span>Adicionar série</span>
                    </button>

                    {ex.sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLastSet(exIdx)}
                        className="btn-ghost"
                        style={{ fontSize: '0.78rem', padding: '6px 10px', color: 'var(--text-muted)' }}
                      >
                        Remover última
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Cardios se houver na rotina */}
        {cardios.length > 0 && (
          <div className="surface-block">
            <span className="section-label">Cardio complementar</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {cardios.map((c, idx) => (
                <div key={c.cardioId + idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div>
                    <strong style={{ fontSize: '0.95rem', display: 'block' }}>{c.name}</strong>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '6px', alignItems: 'center' }}>
                      <input
                        type="number"
                        value={c.durationMinutes}
                        onChange={(e) => updateCardioDuration(idx, parseInt(e.target.value) || 0)}
                        className="set-input"
                        style={{ width: '70px', padding: '6px' }}
                      />
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>min</span>
                      <select
                        value={c.intensity}
                        onChange={(e) => updateCardioIntensity(idx, e.target.value as CardioIntensity)}
                        className="set-input"
                        style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem' }}
                      >
                        <option value="leve">Leve</option>
                        <option value="moderado">Moderado</option>
                        <option value="intenso">Intenso</option>
                      </select>
                    </div>
                    <h4 style={{ 
                      fontFamily: 'var(--font-display)', 
                      fontSize: '1rem', 
                      fontWeight: 800, 
                      color: '#FFFFFF', 
                      margin: 0,
                      lineHeight: 1.2
                    }}>
                      {exercises.length + cIdx + 1}. {c.name}
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCardioCompleted(idx)}
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: c.completed ? 'var(--accent-primary)' : 'var(--bg-input)',
                      color: c.completed ? 'var(--accent-contrast)' : 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <Check size={18} />
                  </button>
                </div>

                {/* Cabeçalho da Tabela sem a coluna ATIVIDADE, distribuindo perfeitamente os conteúdos */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1.2fr 44px',
                  gap: '8px',
                  fontSize: '0.68rem',
                  color: 'var(--text-secondary)',
                  fontWeight: 800,
                  letterSpacing: '0.4px',
                  textAlign: 'center',
                  alignItems: 'center',
                  padding: '0 2px'
                }}>
                  <span>TEMPO (MIN)</span>
                  <span>DISTÂNCIA (KM)</span>
                  <span>INTENSIDADE</span>
                  <span>CHECK</span>
                </div>

                {/* Linha de Inputs Ampla e Bem Distribuída */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1.2fr 44px',
                  gap: '8px',
                  alignItems: 'center'
                }}>
                  {/* 1. Tempo em minutos */}
                  <input
                    type="number"
                    value={c.durationMinutes !== null && c.durationMinutes !== undefined ? c.durationMinutes : ''}
                    placeholder={String(c.placeholderMinutes)}
                    onChange={(e) => updateCardioDuration(cIdx, e.target.value)}
                    className="set-input"
                    style={{
                      height: '38px',
                      padding: '0 8px',
                      fontSize: '0.92rem',
                      textAlign: 'center',
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700
                    }}
                    title="Tempo em minutos"
                  />

                  {/* 2. Distância em km */}
                  <input
                    type="number"
                    step="0.1"
                    value={c.distanceKm !== null && c.distanceKm !== undefined ? c.distanceKm : ''}
                    placeholder={c.placeholderDistanceKm > 0 ? String(c.placeholderDistanceKm) : '0'}
                    onChange={(e) => updateCardioDistance(cIdx, e.target.value)}
                    className="set-input"
                    style={{
                      height: '38px',
                      padding: '0 8px',
                      fontSize: '0.92rem',
                      textAlign: 'center',
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700
                    }}
                    title="Distância em km"
                  />

                  {/* 3. Intensidade */}
                  <select
                    value={c.intensity}
                    onChange={(e) => updateCardioIntensity(cIdx, e.target.value as CardioIntensity)}
                    className="set-input"
                    style={{
                      height: '38px',
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                      padding: '0 8px',
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      textTransform: 'capitalize'
                    }}
                    title="Intensidade"
                  >
                    <option value="leve">Leve</option>
                    <option value="moderado">Moderado</option>
                    <option value="intenso">Intenso</option>
                  </select>

                  {/* 4. Check Concluir */}
                  <button
                    type="button"
                    onClick={() => toggleCardioCompleted(cIdx)}
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: c.completed ? 'var(--accent-green)' : '#232733',
                      color: c.completed ? '#0B0C10' : '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      margin: '0 auto',
                      flexShrink: 0,
                      transition: 'all 0.15s ease'
                    }}
                    title={c.completed ? 'Concluído' : 'Marcar como feito'}
                  >
                    <Check size={18} strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            ))}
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
          <span>Finalizar treino ({calculateTotalVolume().toLocaleString('pt-BR')} kg)</span>
        </button>
      </div>

      {/* 4. Barra Flutuante Automática de Descanso (Não bloqueia a visão do treino) */}
      {isRestRunning && (
        <div
          style={{
            position: 'fixed',
            bottom: 'calc(76px + var(--safe-bottom))',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'calc(100% - 32px)',
            maxWidth: '480px',
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-contrast)',
            borderRadius: '18px',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: 'var(--shadow-floating)',
            zIndex: 60
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Timer size={18} />
            <div>
              <span style={{ fontSize: '0.7rem', opacity: 0.75, display: 'block', lineHeight: 1 }}>
                Descanso ativo
              </span>
              <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800 }}>
                {formatTimer(restSecondsLeft)}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              onClick={() => adjustRestTime(-15)}
              style={{
                background: 'rgba(128,128,128,0.22)',
                color: 'inherit',
                border: 'none',
                borderRadius: '8px',
                padding: '6px 10px',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              -15s
            </button>
            <button
              type="button"
              onClick={() => adjustRestTime(15)}
              style={{
                background: 'rgba(128,128,128,0.22)',
                color: 'inherit',
                border: 'none',
                borderRadius: '8px',
                padding: '6px 10px',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              +15s
            </button>
            <button
              type="button"
              onClick={() => setIsRestRunning(false)}
              style={{
                background: 'transparent',
                color: 'inherit',
                border: 'none',
                padding: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
              title="Pular descanso"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* 5. Modal Limpo de Resumo e Finalização do Treino */}
      {isFinishing && (
        <div className="modal-overlay" onClick={() => setIsFinishing(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, marginBottom: '4px' }}>
              Treino concluído
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
              {cleanDayTitle} • {formatTimer(secondsElapsed)} de duração
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
              marginBottom: '24px'
            }}>
              <div className="surface-block" style={{ padding: '14px' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>
                  Volume total
                </span>
                <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
                  {calculateTotalVolume().toLocaleString('pt-BR')} kg
                </span>
              </div>

              <div className="surface-block" style={{ padding: '14px' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>
                  Séries feitas
                </span>
                <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
                  {completedSetsCount} de {totalSetsCount}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '24px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Peso corporal hoje (opcional, em kg)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Ex: 78.5"
                  value={bodyweightInput}
                  onChange={(e) => setBodyweightInput(e.target.value)}
                  className="agon-input"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Observações da sessão (opcional)
                </label>
                <input
                  type="text"
                  placeholder="Como você se sentiu no treino?"
                  value={workoutNotes}
                  onChange={(e) => setWorkoutNotes(e.target.value)}
                  className="agon-input"
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button type="button" onClick={handleConfirmFinish} className="btn-primary">
                Salvar treino no histórico
              </button>
              <button type="button" onClick={() => setIsFinishing(false)} className="btn-secondary">
                Voltar ao treino
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Anatomia do Exercício */}
      {activeMuscleExercise && (
        <ExerciseMuscleModal
          exercise={activeMuscleExercise}
          onClose={() => setActiveMuscleExercise(null)}
        />
      )}

      {/* Modal de Confirmação */}
      <AgonConfirmModal
        modal={modalConfig}
        onClose={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
