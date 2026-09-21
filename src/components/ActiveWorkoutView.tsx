import React, { useState, useEffect } from 'react';
import type { RoutineDay, WorkoutSession, WorkoutExerciseLog, WorkoutCardioLog, CardioIntensity } from '../types';
import { AgonStorageService, formatDateKey } from '../services/storage';
import { RestTimerModal } from './RestTimerModal';
import { 
  Timer, 
  Check, 
  Plus, 
  Dumbbell, 
  HeartPulse, 
  Bell, 
  Award, 
  Scale, 
  ChevronRight,
  ArrowLeft,
  Activity
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ExerciseMuscleModal } from './ExerciseMuscleModal';
import { AgonConfirmModal, type AgonModalState } from './AgonConfirmModal';
import type { ExerciseDefinition } from '../types';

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
  const [isRestTimerOpen, setIsRestTimerOpen] = useState(false);

  // Modal customizado para confirmações elegantes
  const [modalConfig, setModalConfig] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  // Inicializar exercícios
  const catalog = AgonStorageService.getAllExercises();
  const [exercises, setExercises] = useState<WorkoutExerciseLog[]>(() => {
    return routineDay.exercises.map(cfg => {
      const def = catalog.find(e => e.id === cfg.exerciseId);
      const sets = Array.from({ length: cfg.targetSets || 3 }, (_, i) => ({
        setNumber: i + 1,
        reps: cfg.targetReps || 10,
        weightKg: cfg.targetWeightKg || 20,
        completed: false
      }));

      return {
        exerciseId: cfg.exerciseId,
        exerciseName: cfg.customName || def?.name || 'Exercício',
        primaryMuscles: def?.primaryMuscles || ['chest'],
        sets
      };
    });
  });

  // Inicializar cardios
  const [cardios, setCardios] = useState<WorkoutCardioLog[]>(() => {
    return routineDay.cardios.map(c => ({
      cardioId: c.cardioId,
      name: c.name,
      durationMinutes: c.durationMinutes || 15,
      intensity: c.intensity || 'moderado',
      completed: false
    }));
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

  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Manipulação de séries
  const toggleSetCompleted = (exIndex: number, setIndex: number) => {
    setExercises(prev => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      const sets = [...ex.sets];
      sets[setIndex] = { ...sets[setIndex], completed: !sets[setIndex].completed };
      ex.sets = sets;
      copy[exIndex] = ex;
      return copy;
    });
  };

  const updateSetWeight = (exIndex: number, setIndex: number, val: number) => {
    setExercises(prev => {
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
    setExercises(prev => {
      const copy = [...prev];
      const ex = { ...copy[exIndex] };
      const sets = [...ex.sets];
      sets[setIndex] = { ...sets[setIndex], reps: val };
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
      ex.sets = [
        ...ex.sets,
        {
          setNumber: ex.sets.length + 1,
          reps: lastSet ? lastSet.reps : 10,
          weightKg: lastSet ? lastSet.weightKg : 20,
          completed: false
        }
      ];
      copy[exIndex] = ex;
      return copy;
    });
  };

  // Manipulação de cardio
  const toggleCardioCompleted = (index: number) => {
    setCardios(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], completed: !copy[index].completed };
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

  const updateCardioDuration = (index: number, durationMinutes: number) => {
    setCardios(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], durationMinutes };
      return copy;
    });
  };

  // Cálculo da tonelagem total levantada
  const calculateTotalVolume = (): number => {
    return exercises.reduce((totalEx, ex) => {
      const exVolume = ex.sets
        .filter(s => s.completed)
        .reduce((sum, s) => sum + (s.weightKg * s.reps), 0);
      return totalEx + exVolume;
    }, 0);
  };

  const totalSetsCount = exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const completedSetsCount = exercises.reduce((acc, ex) => acc + ex.sets.filter(s => s.completed).length, 0);
  const progressPercent = totalSetsCount > 0 ? (completedSetsCount / totalSetsCount) * 100 : 0;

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
      notes: workoutNotes
    };

    AgonStorageService.saveWorkoutSession(session);
    onFinish(session);
  };

  return (
    <div style={{ paddingBottom: '32px' }}>
      {/* 1. Header Fixo de Treino Ativo no Estilo GymTrack */}
      <div 
        style={{
          position: 'sticky',
          top: '0',
          zIndex: 40,
          backgroundColor: '#0B0C10',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '10px 0 14px',
          marginBottom: '18px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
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
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
              fontSize: '0.82rem',
              fontWeight: 600
            }}
          >
            <ArrowLeft size={16} />
            Cancelar
          </button>

          {/* Cronômetro Geral da Sessão */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#181A22', padding: '6px 14px', borderRadius: '10px', border: '1px solid var(--border-medium)' }}>
            <Timer size={15} color="var(--accent-blue)" />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1rem', color: '#FFFFFF', letterSpacing: '0.5px' }}>
              {formatTimer(secondsElapsed)}
            </span>
          </div>

          {/* Botão Manual do Cronômetro de Descanso */}
          <button
            onClick={() => setIsRestTimerOpen(true)}
            style={{
              background: 'var(--bg-button)',
              border: '1px solid var(--border-medium)',
              color: '#FFFFFF',
              padding: '6px 12px',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: '0.78rem',
              cursor: 'pointer'
            }}
          >
            <Bell size={14} color="var(--accent-blue)" />
            Descanso
          </button>
        </div>

        {/* Barra de Progresso de Séries */}
        <div style={{ marginTop: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-secondary)', marginBottom: '5px' }}>
            <span style={{ fontWeight: 600, color: '#FFFFFF' }}>
              {routineDay.name.replace(/^Treino\s+[A-Za-z0-9]+\s*[-:]\s*/i, '').trim() || routineDay.name}
            </span>
            <span>{completedSetsCount} de {totalSetsCount} séries ({Math.round(progressPercent)}%)</span>
          </div>
          <div style={{ width: '100%', height: '5px', backgroundColor: '#1C1F28', borderRadius: '4px', overflow: 'hidden' }}>
            <div 
              style={{ 
                width: `${progressPercent}%`, 
                height: '100%', 
                backgroundColor: 'var(--accent-blue)', 
                transition: 'width 0.3s ease'
              }} 
            />
          </div>
        </div>
      </div>

      {/* 2. Lista de Exercícios (Caixas de Treino Aprimoradas) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {exercises.map((ex, exIdx) => (
          <div 
            key={ex.exerciseId + '-' + exIdx} 
            className="workout-routine-card"
            style={{ flexDirection: 'column', alignItems: 'stretch', gap: '12px', padding: '16px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div 
                  onClick={() => handleOpenMuscleModal(ex.exerciseId, ex.exerciseName)}
                  style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: '#232733', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                  title="Ver ativação muscular 2D"
                >
                  <Dumbbell size={15} color="var(--accent-blue)" />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <h4 
                    onClick={() => handleOpenMuscleModal(ex.exerciseId, ex.exerciseName)}
                    style={{ fontFamily: 'var(--font-display)', fontSize: '0.98rem', fontWeight: 800, color: '#FFFFFF', cursor: 'pointer' }}
                    title="Toque para ver os músculos 2D ativados"
                  >
                    {exIdx + 1}. {ex.exerciseName}
                  </h4>
                  <button
                    type="button"
                    onClick={() => handleOpenMuscleModal(ex.exerciseId, ex.exerciseName)}
                    style={{ background: 'none', border: 'none', color: 'var(--accent-blue)', cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center' }}
                    title="Ver mapa anatômico 2D deste exercício"
                  >
                    <Activity size={14} />
                  </button>
                </div>
              </div>

              <span className="badge badge-blue">
                {ex.sets.filter(s => s.completed).length}/{ex.sets.length} séries
              </span>
            </div>

            {/* Cabeçalho da Tabela de Séries */}
            <div className="set-table-header">
              <span>SET</span>
              <span>CARGA (KG)</span>
              <span>REPS</span>
              <span>CHECK</span>
            </div>

            {/* Linhas de Séries */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
              {ex.sets.map((s, sIdx) => (
                <div
                  key={s.setNumber}
                  className="set-table-row"
                  style={{
                    backgroundColor: s.completed ? 'rgba(41, 121, 255, 0.08)' : '#101217',
                    borderColor: s.completed ? 'rgba(41, 121, 255, 0.4)' : 'var(--border-subtle)'
                  }}
                >
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '0.85rem', color: s.completed ? 'var(--accent-blue)' : 'var(--text-secondary)', textAlign: 'center' }}>
                    {s.setNumber}
                  </span>

                  <input
                    type="number"
                    value={s.weightKg}
                    onChange={(e) => updateSetWeight(exIdx, sIdx, parseFloat(e.target.value) || 0)}
                    className="set-input"
                  />

                  <input
                    type="number"
                    value={s.reps}
                    onChange={(e) => updateSetReps(exIdx, sIdx, parseInt(e.target.value) || 0)}
                    className="set-input"
                  />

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

        {/* 3. Seção de Cardio */}
        {cardios.length > 0 && (
          <div className="workout-routine-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <HeartPulse size={16} color="var(--accent-lime)" />
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.98rem', fontWeight: 800, color: '#FFFFFF' }}>
                Cardio Programado
              </h4>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {cardios.map((c, cIdx) => (
                <div
                  key={c.cardioId + '-' + cIdx}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    backgroundColor: c.completed ? 'rgba(184, 245, 0, 0.08)' : '#101217',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '10px',
                    padding: '10px 12px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#FFFFFF' }}>{c.name}</span>
                    <button
                      onClick={() => toggleCardioCompleted(cIdx)}
                      style={{
                        background: c.completed ? 'var(--accent-lime)' : '#232733',
                        color: c.completed ? '#0B0C10' : 'var(--text-secondary)',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '5px 10px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        cursor: 'pointer',
                        fontSize: '0.75rem',
                        fontWeight: 700
                      }}
                    >
                      <Check size={13} strokeWidth={2.5} />
                      {c.completed ? 'Feito' : 'Concluir'}
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Minutos:</label>
                      <input
                        type="number"
                        value={c.durationMinutes}
                        onChange={(e) => updateCardioDuration(cIdx, parseInt(e.target.value) || 0)}
                        style={{
                          width: '54px',
                          background: '#191C24',
                          border: '1px solid var(--border-medium)',
                          borderRadius: '6px',
                          color: '#FFFFFF',
                          padding: '4px',
                          textAlign: 'center',
                          fontSize: '0.82rem',
                          outline: 'none'
                        }}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Intensidade:</label>
                      <select
                        value={c.intensity}
                        onChange={(e) => updateCardioIntensity(cIdx, e.target.value as CardioIntensity)}
                        style={{
                          background: '#191C24',
                          border: '1px solid var(--border-medium)',
                          borderRadius: '6px',
                          color: '#FFFFFF',
                          padding: '4px 8px',
                          fontSize: '0.8rem',
                          outline: 'none'
                        }}
                      >
                        <option value="leve">Leve</option>
                        <option value="moderado">Moderado</option>
                        <option value="intenso">Intenso</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Botão Finalizar Treino */}
        <button
          type="button"
          onClick={handleOpenFinishModal}
          className="btn-primary"
          style={{ padding: '16px', fontSize: '1rem', marginTop: '6px' }}
        >
          <Award size={18} />
          FINALIZAR TREINO E SALVAR CARGAS
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Cronômetro Manual de Descanso */}
      <RestTimerModal
        isOpen={isRestTimerOpen}
        onClose={() => setIsRestTimerOpen(false)}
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
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                <Timer size={14} color="var(--accent-blue)" />
                <span>Duração Total: {formatTimer(secondsElapsed)}</span>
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

      {/* Modal de Confirmações e Avisos Estilizado */}
      <AgonConfirmModal
        modal={modalConfig}
        onClose={() => setModalConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
