import React, { useState, useEffect } from 'react';
import type { RoutineDay, WorkoutSession, WorkoutExerciseLog, WorkoutCardioLog, CardioIntensity } from '../types';
import { AgonStorageService, formatDateKey } from '../services/storage';
import { SupabaseSyncService } from '../services/supabaseSyncService';
import { FloatingRestTimer } from './FloatingRestTimer';
import { ManualRestTimerModal } from './ManualRestTimerModal';
import SoundService from '../utils/audio';
import { 
  Timer, 
  Check, 
  Plus, 
  HeartPulse, 
  Award, 
  Scale, 
  Trash2, 
  Info,
  X,
  ChevronDown 
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ExerciseMuscleModal } from './ExerciseMuscleModal';
import { AgonConfirmModal, type AgonModalState } from './AgonConfirmModal';
import type { ExerciseDefinition, MuscleGroup } from '../types';
import { CardioIcon } from './CardioIcon';

interface ActiveWorkoutSet {
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
  placeholderWeight: number;
  placeholderReps: number;
  completed: boolean;
  rpe?: number;
}

interface ActiveWorkoutExercise {
  exerciseId: string;
  exerciseName: string;
  primaryMuscles?: MuscleGroup[];
  restSeconds?: number;
  sets: ActiveWorkoutSet[];
}

interface ActiveWorkoutCardio {
  cardioId: string;
  name: string;
  durationMinutes: number | null;
  distanceKm: number | null;
  placeholderMinutes: number;
  placeholderDistanceKm: number;
  intensity: CardioIntensity;
  completed: boolean;
}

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
  onCancel
}) => {
  // Timer geral do treino
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  // Temporizador de descanso manual flutuante acima do menu inferior
  const [restSecondsRemaining, setRestSecondsRemaining] = useState<number>(0);
  const [restTotalSeconds, setRestTotalSeconds] = useState<number>(0);
  const [restExerciseName, setRestExerciseName] = useState<string>('');
  const [isManualTimerModalOpen, setIsManualTimerModalOpen] = useState<boolean>(false);
  const [manualTimerExercise, setManualTimerExercise] = useState<string>('');
  const [manualTimerDefaultSeconds, setManualTimerDefaultSeconds] = useState<number>(60);

  // Modal customizado para confirmações elegantes
  const [modalConfig, setModalConfig] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  // Ativar classe para cabeçalho imersivo em tela cheia durante o treino
  useEffect(() => {
    document.body.classList.add('active-workout-running');
    return () => {
      document.body.classList.remove('active-workout-running');
    };
  }, []);

  // Menu Inferior para Ações de Exercício e Sets (Sem borda, encostando nas margens laterais e inferiores)
  const [bottomActionMenu, setBottomActionMenu] = useState<{
    type: 'exercise' | 'set' | 'cardio';
    exerciseIndex?: number;
    exerciseName?: string;
    setIndex?: number;
    cardioIndex?: number;
    cardioName?: string;
  } | null>(null);

  // Inicializar exercícios com placeholders (0 se nunca feito, ou última realização registrada)
  const catalog = AgonStorageService.getAllExercises();
  const [exercises, setExercises] = useState<ActiveWorkoutExercise[]>(() => {
    return routineDay.exercises.map(cfg => {
      const def = catalog.find(e => e.id === cfg.exerciseId);
      const exName = cfg.customName || def?.name || 'Exercício';
      const history = AgonStorageService.getExerciseHistory(cfg.exerciseId, exName);
      const numSets = cfg.sets && cfg.sets.length > 0 ? cfg.sets.length : (cfg.targetSets || 3);

      const sets: ActiveWorkoutSet[] = Array.from({ length: numSets }, (_, i) => {
        let placeholderWeight = 0;
        let placeholderReps = 0;

        if (cfg.sets && cfg.sets[i] && (cfg.sets[i].weightKg !== undefined || cfg.sets[i].reps !== undefined)) {
          placeholderWeight = cfg.sets[i].weightKg ?? 0;
          placeholderReps = cfg.sets[i].reps ?? 10;
        } else if (history) {
          if (history.sets && history.sets[i]) {
            placeholderWeight = history.sets[i].weightKg ?? 0;
            placeholderReps = history.sets[i].reps ?? 0;
          } else {
            placeholderWeight = history.lastWeightKg ?? 0;
            placeholderReps = history.lastReps ?? 0;
          }
        } else {
          placeholderWeight = cfg.targetWeightKg ?? 0;
          placeholderReps = cfg.targetReps ?? 10;
        }

        return {
          setNumber: i + 1,
          weightKg: null, // null exibe o placeholder cinza até o usuário digitar ou concluir
          reps: null,
          placeholderWeight,
          placeholderReps,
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

  // Inicializar cardios com placeholders (0 se nunca feito, ou histórico)
  const [cardios, setCardios] = useState<ActiveWorkoutCardio[]>(() => {
    return (routineDay.cardios || []).map(c => {
      const history = AgonStorageService.getCardioHistory(c.cardioId, c.name);
      const placeholderMinutes = history ? history.lastMinutes : (c.durationMinutes || 0);
      const placeholderDistanceKm = history ? history.lastDistanceKm : (c.distanceKm || 0);

      return {
        cardioId: c.cardioId,
        name: c.name,
        durationMinutes: null,
        distanceKm: null,
        placeholderMinutes,
        placeholderDistanceKm,
        intensity: c.intensity || 'moderado',
        completed: false
      };
    });
  });

  // Modal de celebração e finalização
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

  // Contador geral do treino
  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsElapsed(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Efeito de contagem decrescente do descanso temporário
  useEffect(() => {
    if (restSecondsRemaining <= 0) return;

    const interval = setInterval(() => {
      setRestSecondsRemaining(prev => {
        if (prev <= 1) {
          SoundService.playFinishAlert();
          return 0;
        }
        if (prev <= 4 && prev > 1) {
          SoundService.playTick();
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [restSecondsRemaining]);

  const handleOpenManualTimer = (exerciseName?: string, defaultSec?: number) => {
    setManualTimerExercise(exerciseName || '');
    setManualTimerDefaultSeconds(defaultSec || 60);
    setIsManualTimerModalOpen(true);
  };

  const handleStartRestTimer = (seconds: number, exerciseName?: string) => {
    const duration = Math.max(5, seconds);
    setRestTotalSeconds(duration);
    setRestSecondsRemaining(duration);
    setRestExerciseName(exerciseName || manualTimerExercise || '');
    SoundService.playTick();
  };

  const handleAddSeconds = (seconds: number) => {
    setRestSecondsRemaining(prev => prev + seconds);
    setRestTotalSeconds(prev => Math.max(prev, restSecondsRemaining + seconds));
  };

  const handleSubtractSeconds = (seconds: number) => {
    setRestSecondsRemaining(prev => {
      const next = prev - seconds;
      if (next <= 0) {
        SoundService.playFinishAlert();
        return 0;
      }
      return next;
    });
  };

  const handleDismissRestTimer = () => {
    setRestSecondsRemaining(0);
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

  const formatDurationDisplay = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) {
      return `${hrs}h ${String(mins).padStart(2, '0')} min`;
    }
    if (mins > 0) {
      return `${mins} min ${String(secs).padStart(2, '0')}s`;
    }
    return `${secs}s`;
  };

  // Manipulação de séries: ao concluir, se estiver em placeholder, o placeholder sai e vira número real
  const toggleSetCompleted = (exIndex: number, setIndex: number) => {
    setExercises(prev => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      const sets = [...ex.sets];
      const current = sets[setIndex];
      const willBeCompleted = !current.completed;

      let newWeight = current.weightKg;
      let newReps = current.reps;

      if (willBeCompleted) {
        // Se estava em placeholder (null), assume o valor do placeholder como número real
        if (newWeight === null || newWeight === undefined) {
          newWeight = current.placeholderWeight;
        }
        if (newReps === null || newReps === undefined) {
          newReps = current.placeholderReps;
        }

        // Salvar imediatamente no histórico para ficar gravado como o novo placeholder futuro
        AgonStorageService.recordCompletedSet(
          ex.exerciseId,
          current.setNumber,
          newWeight,
          newReps
        );
      }

      sets[setIndex] = {
        ...current,
        weightKg: newWeight,
        reps: newReps,
        completed: willBeCompleted
      };

      ex.sets = sets;
      copy[exIndex] = ex;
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
  };

  // Manipulação de cardio: ao concluir, se estiver em placeholder, o placeholder sai e vira número real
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

  const updateCardioDistance = (index: number, rawVal: string) => {
    setCardios(prev => {
      const copy = [...prev];
      const val = rawVal.trim() === '' ? null : parseFloat(rawVal);
      copy[index] = { ...copy[index], distanceKm: isNaN(val as any) ? null : val };
      return copy;
    });
  };

  const removeCardio = (index: number) => {
    setCardios(prev => prev.filter((_, i) => i !== index));
  };

  const removeExercise = (index: number) => {
    setExercises(prev => prev.filter((_, i) => i !== index));
  };

  const removeSet = (exerciseIndex: number, setIndex: number) => {
    setExercises(prev => {
      const copy = [...prev];
      const ex = { ...copy[exerciseIndex] };
      const updatedSets = ex.sets
        .filter((_, i) => i !== setIndex)
        .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
      ex.sets = updatedSets;
      copy[exerciseIndex] = ex;
      return copy;
    });
  };



  // Cálculo da tonelagem total levantada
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
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#2979FF', '#B8F500', '#00E676', '#FFFFFF']
      });
    } catch {
      // fallback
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

  return (
    <div style={{ paddingBottom: '90px' }}>
      {/* 1. Header Sticky Imersivo de Treino Ativo (Layout Hevy / GymTrack no Padrão Agon) */}
      <div className="active-workout-header">
        {/* Linha Superior: Chevron (Minimizar/Cancelar) + Timer de Descanso | Título Central | Botão Finalizar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px'
        }}>
          {/* Esquerda: Chevron Down + Timer de Descanso */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => {
                setModalConfig({
                  isOpen: true,
                  type: 'danger',
                  title: 'Cancelar Treino?',
                  message: 'Deseja realmente cancelar este treino? Todas as séries registradas nesta sessão serão descartadas.',
                  confirmText: 'Sim, Cancelar',
                  cancelText: 'Continuar Treinando',
                  onConfirm: onCancel
                });
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-blue)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: '4px',
                borderRadius: '8px'
              }}
              title="Cancelar / Sair do treino"
            >
              <ChevronDown size={24} strokeWidth={2.5} />
            </button>

            <button
              type="button"
              onClick={() => handleOpenManualTimer()}
              style={{
                background: restSecondsRemaining > 0 ? 'rgba(41, 121, 255, 0.18)' : 'none',
                border: 'none',
                color: restSecondsRemaining > 0 ? 'var(--accent-blue)' : '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: '5px',
                borderRadius: '8px',
                position: 'relative'
              }}
              title={restSecondsRemaining > 0 ? `Descanso: ${restSecondsRemaining}s` : 'Temporizador de descanso'}
            >
              <Timer size={20} strokeWidth={2.2} />
              {restSecondsRemaining > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '1px',
                  right: '1px',
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--accent-blue)',
                  boxShadow: '0 0 6px var(--accent-blue)'
                }} />
              )}
            </button>
          </div>

          {/* Centro: Nome do Treino Atual */}
          <div style={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
            <h3 style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1rem',
              fontWeight: 800,
              color: '#FFFFFF',
              margin: 0,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              letterSpacing: '0.3px'
            }}>
              {routineDay.name}
            </h3>
          </div>

          {/* Direita: Botão Finalizar */}
          <div style={{ flexShrink: 0 }}>
            <button
              type="button"
              onClick={handleOpenFinishModal}
              style={{
                backgroundColor: 'var(--accent-blue)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '7px 16px',
                fontFamily: 'var(--font-display)',
                fontSize: '0.85rem',
                fontWeight: 800,
                letterSpacing: '0.4px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: '0 2px 10px rgba(41, 121, 255, 0.35)'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1E6BFF')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--accent-blue)')}
              title="Finalizar treino"
            >
              Finalizar
            </button>
          </div>
        </div>

        {/* Linha de Acento / Progresso do Treino */}
        <div style={{
          width: '100%',
          height: '3px',
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
          borderRadius: '2px',
          overflow: 'hidden',
          margin: '12px 0 12px'
        }}>
          <div 
            style={{ 
              width: `${progressPercent}%`, 
              height: '100%', 
              backgroundColor: 'var(--accent-blue)', 
              borderRadius: '2px',
              transition: 'width 0.3s ease'
            }} 
          />
        </div>

        {/* 3 Colunas de Métricas: Duração | Volume | Séries */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '12px',
          textAlign: 'left'
        }}>
          {/* 1. Duração */}
          <div>
            <span style={{
              display: 'block',
              fontSize: '0.72rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '2px',
              letterSpacing: '0.2px'
            }}>
              Duração
            </span>
            <span style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.02rem',
              fontWeight: 800,
              color: '#FFFFFF',
              whiteSpace: 'nowrap'
            }}>
              {formatDurationDisplay(secondsElapsed)}
            </span>
          </div>

          {/* 2. Volume */}
          <div>
            <span style={{
              display: 'block',
              fontSize: '0.72rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '2px',
              letterSpacing: '0.2px'
            }}>
              Volume
            </span>
            <span style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.02rem',
              fontWeight: 800,
              color: '#FFFFFF',
              whiteSpace: 'nowrap'
            }}>
              {calculateTotalVolume() > 0 ? `${calculateTotalVolume().toLocaleString('pt-BR')} kg` : '0 kg'}
            </span>
          </div>

          {/* 3. Séries */}
          <div>
            <span style={{
              display: 'block',
              fontSize: '0.72rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '2px',
              letterSpacing: '0.2px'
            }}>
              Séries
            </span>
            <span style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.02rem',
              fontWeight: 800,
              color: '#FFFFFF',
              whiteSpace: 'nowrap'
            }}>
              {completedSetsCount}
              <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600, marginLeft: '3px' }}>
                /{totalSetsCount}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. Lista de Exercícios (Sem card cinza por fora, layout limpo e integrado) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {exercises.map((ex, exIdx) => (
          <div 
            key={ex.exerciseId + '-' + exIdx} 
            style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '10px 2px 14px', borderBottom: '1px solid rgba(255, 255, 255, 0.07)' }}
          >
            {/* Linha Superior: Nome do Exercício com toque para menu inferior de opções */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 
                onClick={() => setBottomActionMenu({
                  type: 'exercise',
                  exerciseIndex: exIdx,
                  exerciseName: ex.exerciseName
                })}
                style={{ 
                  fontFamily: 'var(--font-display)', 
                  fontSize: '1rem', 
                  fontWeight: 800, 
                  color: '#FFFFFF', 
                  cursor: 'pointer',
                  margin: 0,
                  lineHeight: 1.2
                }}
                title="Toque para gerenciar este exercício"
              >
                {exIdx + 1}. {ex.exerciseName}
              </h4>
            </div>

            {/* Linha Abaixo do Nome: Quantidade de Séries e Botão de Descanso */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '2px' }}>
              {/* Card de Séries com Cor Sólida Azul */}
              <span 
                style={{
                  backgroundColor: 'var(--accent-blue)',
                  color: '#FFFFFF',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  padding: '3px 10px',
                  borderRadius: '6px',
                  boxShadow: '0 2px 8px rgba(41, 121, 255, 0.4)',
                  letterSpacing: '0.2px',
                  display: 'inline-flex',
                  alignItems: 'center'
                }}
              >
                {ex.sets.filter(s => s.completed).length}/{ex.sets.length} séries
              </span>

              {/* Botão de Descanso (Aumentado, sem card / sem borda / sem fundo) */}
              <button
                type="button"
                onClick={() => handleOpenManualTimer(ex.exerciseName, ex.restSeconds)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent-blue)',
                  padding: '2px 0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  transition: 'opacity 0.15s ease'
                }}
                title={`Definir descanso manual para ${ex.exerciseName}`}
              >
                <Timer size={16} strokeWidth={2.4} />
                Descanso
              </button>
            </div>

            {/* Cabeçalho da Tabela de Séries */}
            <div className="set-table-header">
              <span>SET</span>
              <span>CARGA (KG)</span>
              <span>REPS</span>
              <span>CHECK</span>
            </div>

            {/* Linhas de Séries (Toque no número do set para abrir menu de remoção/gerenciamento) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
              {ex.sets.map((s, sIdx) => (
                <div
                  key={s.setNumber}
                  className="set-table-row"
                  style={{
                    backgroundColor: 'transparent',
                    border: 'none',
                    padding: '3px 0'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setBottomActionMenu({
                      type: 'set',
                      exerciseIndex: exIdx,
                      exerciseName: ex.exerciseName,
                      setIndex: sIdx
                    })}
                    title={`Toque para gerenciar a série ${s.setNumber}`}
                    style={{ 
                      fontFamily: 'var(--font-display)', 
                      fontWeight: 800, 
                      fontSize: '0.85rem', 
                      color: s.completed ? 'var(--accent-blue)' : '#FFFFFF', 
                      backgroundColor: s.completed ? 'rgba(41, 121, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                      border: 'none',
                      borderRadius: '8px',
                      height: '36px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {s.setNumber}
                  </button>

                  <input
                    type="number"
                    value={s.weightKg !== null && s.weightKg !== undefined ? s.weightKg : ''}
                    placeholder={String(s.placeholderWeight)}
                    onChange={(e) => updateSetWeight(exIdx, sIdx, e.target.value)}
                    className="set-input"
                    title="Carga em kg"
                    style={{
                      borderColor: s.completed ? 'rgba(41, 121, 255, 0.4)' : undefined,
                      color: s.weightKg !== null ? '#FFFFFF' : '#8E95A5',
                      height: '36px'
                    }}
                  />

                  <input
                    type="number"
                    value={s.reps !== null && s.reps !== undefined ? s.reps : ''}
                    placeholder={String(s.placeholderReps)}
                    onChange={(e) => updateSetReps(exIdx, sIdx, e.target.value)}
                    className="set-input"
                    title="Repetições"
                    style={{
                      borderColor: s.completed ? 'rgba(41, 121, 255, 0.4)' : undefined,
                      color: s.reps !== null ? '#FFFFFF' : '#8E95A5',
                      height: '36px'
                    }}
                  />

                  {/* Botão Concluir Série (Check) Mantido do Jeito que Estava */}
                  <button
                    type="button"
                    onClick={() => toggleSetCompleted(exIdx, sIdx)}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: s.completed ? 'var(--accent-blue)' : '#232733',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      margin: '0 auto',
                      flexShrink: 0,
                      transition: 'all 0.15s ease'
                    }}
                    title={s.completed ? 'Série concluída' : 'Marcar como concluída'}
                  >
                    <Check size={18} strokeWidth={2.5} />
                  </button>
                </div>
              ))}
            </div>

            {/* Botão + Adicionar Série */}
            <button
              type="button"
              onClick={() => addExtraSet(exIdx)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-blue)',
                fontFamily: 'var(--font-display)',
                fontSize: '0.78rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                marginTop: '4px',
                cursor: 'pointer'
              }}
            >
              <Plus size={14} />
              Adicionar Série
            </button>
          </div>
        ))}

        {/* 3. Exercícios de Cardio (Nome no lugar de 'CARDIO AERÓBICO', sem coluna atividade, conteúdos bem distribuídos) */}
        {cardios.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {cardios.map((c, cIdx) => (
              <div 
                key={c.cardioId + '-' + cIdx} 
                style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '10px', 
                  padding: '10px 2px 14px', 
                  borderBottom: '1px solid rgba(255, 255, 255, 0.07)' 
                }}
              >
                {/* Linha Superior: Nome do Cardio com clique para menu inferior */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                  <div
                    onClick={() => setBottomActionMenu({
                      type: 'cardio',
                      cardioIndex: cIdx,
                      cardioName: c.name
                    })}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
                    title="Toque para gerenciar este cardio"
                  >
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(0, 230, 118, 0.12)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <CardioIcon type={c.cardioId} name={c.name} size={16} color="var(--accent-green)" />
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

        {/* 4. Botão Finalizar Treino (Apenas 'Finalizar treino', sem emojis ou ícones) */}
        <button
          type="button"
          onClick={handleOpenFinishModal}
          className="btn-primary"
          style={{ padding: '16px', fontSize: '1rem', marginTop: '14px' }}
        >
          Finalizar treino
        </button>
      </div>

      {/* Temporizador Flutuante Acima do Menu Inferior */}
      <FloatingRestTimer
        exerciseName={restExerciseName}
        remainingSeconds={restSecondsRemaining}
        totalSeconds={restTotalSeconds}
        onAddSeconds={handleAddSeconds}
        onSubtractSeconds={handleSubtractSeconds}
        onDismiss={handleDismissRestTimer}
      />

      {/* Modal para Ajuste Manual do Temporizador de Exercício */}
      <ManualRestTimerModal
        isOpen={isManualTimerModalOpen}
        exerciseName={manualTimerExercise}
        defaultSeconds={manualTimerDefaultSeconds}
        onStart={(sec) => handleStartRestTimer(sec, manualTimerExercise)}
        onClose={() => setIsManualTimerModalOpen(false)}
      />

      {/* Modal de Conclusão */}
      {isFinishing && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ textAlign: 'center' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#232733', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <Award size={32} color="var(--accent-blue)" />
            </div>

            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 800, color: '#FFFFFF' }}>
              Treino Finalizado!
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
              Seu esforço e tonelagem foram registrados com sucesso.
            </p>

            {/* Destaque da Tonelagem Total */}
            <div 
              style={{
                backgroundColor: '#101217',
                border: '1px solid var(--border-medium)',
                borderRadius: '14px',
                padding: '16px',
                margin: '20px 0'
              }}
            >
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 700 }}>
                Volume Total de Carga
              </span>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 900, color: '#FFFFFF', marginTop: '4px' }}>
                {calculateTotalVolume().toLocaleString('pt-BR')} <span style={{ fontSize: '1.1rem', color: 'var(--accent-blue)' }}>kg</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Timer size={14} color="var(--accent-blue)" />
                  <span>Duração: {formatTimer(secondsElapsed)}</span>
                </div>
                {cardios.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <HeartPulse size={14} color="var(--accent-green)" />
                    <span>Cardio: {cardios.filter(c => c.completed).length}/{cardios.length}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Campo Opcional de Pesagem Diária */}
            <div style={{ textAlign: 'left', marginBottom: '16px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 600 }}>
                <Scale size={15} color="var(--accent-blue)" />
                Registrar peso corporal de hoje (opcional)
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder="Ex: 78.5"
                  value={bodyweightInput}
                  onChange={(e) => setBodyweightInput(e.target.value)}
                  className="agon-input"
                  style={{ paddingRight: '40px' }}
                />
                <span style={{ position: 'absolute', right: '14px', top: '12px', color: 'var(--text-secondary)', fontWeight: 700, fontSize: '0.85rem' }}>
                  kg
                </span>
              </div>
            </div>

            {/* Observações */}
            <div style={{ textAlign: 'left', marginBottom: '22px' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 600 }}>
                Observações do Treino (opcional)
              </label>
              <textarea
                placeholder="Ex: Ótima intensidade, progressão de carga no supino."
                value={workoutNotes}
                onChange={(e) => setWorkoutNotes(e.target.value)}
                className="agon-input"
                rows={2}
                style={{ resize: 'none' }}
              />
            </div>

            {/* Ações */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setIsFinishing(false)}
                className="btn-secondary"
                style={{ flex: 1 }}
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={handleConfirmFinish}
                className="btn-primary"
                style={{ flex: 2 }}
              >
                Salvar Sessão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Anatomia 2D do Exercício */}
      {activeMuscleExercise && (
        <ExerciseMuscleModal
          exercise={activeMuscleExercise}
          onClose={() => setActiveMuscleExercise(null)}
        />
      )}

      {/* Menu Inferior sem Borda Encostando nas Margens Totais Laterais e Inferiores */}
      {bottomActionMenu && (
        <div
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            width: '100%',
            zIndex: 90,
            backgroundColor: '#141722',
            border: 'none',
            borderRadius: '16px 16px 0 0',
            padding: '16px 20px calc(16px + var(--safe-bottom))',
            boxShadow: '0 -10px 40px rgba(0, 0, 0, 0.95)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            animation: 'slideUp 0.18s ease-out',
            boxSizing: 'border-box'
          }}
        >
          {/* Header do Menu: Identificação e Botão Fechar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span style={{
                fontSize: '0.70rem',
                color: '#8E95A5',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.6px'
              }}>
                {bottomActionMenu.type === 'exercise'
                  ? 'Exercício Selecionado'
                  : bottomActionMenu.type === 'set'
                    ? 'Série Selecionada'
                    : 'Cardio Selecionado'}
              </span>
              <span style={{
                fontSize: '1rem',
                color: '#FFFFFF',
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {bottomActionMenu.type === 'set'
                  ? `Série ${(bottomActionMenu.setIndex ?? 0) + 1} • ${bottomActionMenu.exerciseName}`
                  : bottomActionMenu.type === 'cardio'
                    ? bottomActionMenu.cardioName
                    : bottomActionMenu.exerciseName}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setBottomActionMenu(null)}
              title="Fechar menu"
              style={{
                background: 'none',
                border: 'none',
                color: '#8E95A5',
                cursor: 'pointer',
                padding: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#FFFFFF')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#8E95A5')}
            >
              <X size={20} />
            </button>
          </div>

          {/* Ação Concluir / Desmarcar Série para séries */}
          {bottomActionMenu.type === 'set' && bottomActionMenu.exerciseIndex !== undefined && bottomActionMenu.setIndex !== undefined && (
            <button
              type="button"
              onClick={() => {
                toggleSetCompleted(bottomActionMenu.exerciseIndex!, bottomActionMenu.setIndex!);
                setBottomActionMenu(null);
              }}
              style={{
                width: '100%',
                backgroundColor: exercises[bottomActionMenu.exerciseIndex].sets[bottomActionMenu.setIndex]?.completed ? '#232733' : 'var(--accent-blue)',
                border: 'none',
                borderRadius: '12px',
                padding: '12px 20px',
                color: '#FFFFFF',
                fontFamily: 'var(--font-display)',
                fontSize: '0.88rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                cursor: 'pointer'
              }}
            >
              <Check size={16} strokeWidth={2.4} />
              {exercises[bottomActionMenu.exerciseIndex].sets[bottomActionMenu.setIndex]?.completed ? 'DESMARCAR SÉRIE' : 'CONCLUIR SÉRIE'}
            </button>
          )}

          {/* Ver mapa 2D para exercício */}
          {bottomActionMenu.type === 'exercise' && bottomActionMenu.exerciseIndex !== undefined && (
            <button
              type="button"
              onClick={() => {
                handleOpenMuscleModal(exercises[bottomActionMenu.exerciseIndex!].exerciseId, bottomActionMenu.exerciseName!);
                setBottomActionMenu(null);
              }}
              style={{
                width: '100%',
                backgroundColor: 'rgba(41, 121, 255, 0.12)',
                border: 'none',
                borderRadius: '12px',
                padding: '12px 20px',
                color: 'var(--accent-blue)',
                fontFamily: 'var(--font-display)',
                fontSize: '0.88rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                cursor: 'pointer'
              }}
            >
              <Info size={16} strokeWidth={2.4} />
              VER TRABALHO MUSCULAR 2D
            </button>
          )}

          {/* Botão com a Mesma Formatação do Remover Rotina (vermelho sólido, sem borda) */}
          <button
            type="button"
            onClick={() => {
              if (bottomActionMenu.type === 'exercise' && bottomActionMenu.exerciseIndex !== undefined) {
                removeExercise(bottomActionMenu.exerciseIndex);
              } else if (bottomActionMenu.type === 'set' && bottomActionMenu.exerciseIndex !== undefined && bottomActionMenu.setIndex !== undefined) {
                removeSet(bottomActionMenu.exerciseIndex, bottomActionMenu.setIndex);
              } else if (bottomActionMenu.type === 'cardio' && bottomActionMenu.cardioIndex !== undefined) {
                removeCardio(bottomActionMenu.cardioIndex);
              }
              setBottomActionMenu(null);
            }}
            style={{
              width: '100%',
              backgroundColor: '#DC2626',
              border: 'none',
              borderRadius: '12px',
              padding: '13px 20px',
              color: '#FFFFFF',
              fontFamily: 'var(--font-display)',
              fontSize: '0.88rem',
              fontWeight: 800,
              letterSpacing: '0.6px',
              textTransform: 'uppercase',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer',
              transition: 'background-color 0.2s ease',
              boxShadow: '0 2px 6px rgba(220, 38, 38, 0.35)'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#B91C1C')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#DC2626')}
          >
            <Trash2 size={16} strokeWidth={2.4} />
            {bottomActionMenu.type === 'exercise'
              ? 'REMOVER ESTE EXERCÍCIO'
              : bottomActionMenu.type === 'set'
                ? `REMOVER SÉRIE ${(bottomActionMenu.setIndex ?? 0) + 1}`
                : 'REMOVER ESTE CARDIO'}
          </button>
        </div>
      )}

      {/* Modal de Confirmações e Avisos Estilizado */}
      <AgonConfirmModal
        modal={modalConfig}
        onClose={() => setModalConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
