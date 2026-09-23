import React, { useState } from 'react';
import type { Routine, RoutineDay, ExerciseDefinition, RoutineExerciseConfig, RoutineSetTarget, MuscleGroup, CardioDefinition } from '../types';
import { AgonStorageService } from '../services/storage';
import { ExerciseIcon } from './ExerciseIcon';
import { ExerciseMuscleModal } from './ExerciseMuscleModal';
import { CardioIcon } from './CardioIcon';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Search,
  Activity,
  X,
  GripVertical,
  Info,
  Timer
} from 'lucide-react';
import { AgonConfirmModal, type AgonModalState } from './AgonConfirmModal';
import { ANATOMICAL_MEMBERS, IsolatedMuscleSVG } from './MuscleMap2D';
import { SupabaseSyncService } from '../services/supabaseSyncService';

interface RoutineEditorPageProps {
  initialRoutine?: Routine | null;
  onSave: (routine: Routine) => void;
  onCancel: () => void;
  onDelete?: (routineId: string) => void;
}

const MUSCLE_NAMES: Record<MuscleGroup, string> = {
  chest: 'Peitoral Maior',
  front_delts: 'Deltoide Anterior',
  side_delts: 'Deltoide Lateral',
  rear_delts: 'Deltoide Posterior',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  forearms: 'Antebraços',
  abs: 'Abdômen',
  obliques: 'Oblíquos',
  traps: 'Trapézio',
  lats: 'Dorsais',
  lower_back: 'Lombar',
  glutes: 'Glúteos',
  quads: 'Quadríceps',
  hamstrings: 'Posterior de Coxa',
  calves: 'Panturrilhas'
};

export const RoutineEditorPage: React.FC<RoutineEditorPageProps> = ({
  initialRoutine,
  onSave,
  onCancel,
  onDelete
}) => {
  const allExercises = AgonStorageService.getAllExercises();

  const [routineName, setRoutineName] = useState(initialRoutine?.name || '');
  const [routineDesc, setRoutineDesc] = useState(initialRoutine?.description || '');
  const [days, setDays] = useState<RoutineDay[]>(() => {
    if (initialRoutine && initialRoutine.days.length > 0) {
      return JSON.parse(JSON.stringify(initialRoutine.days));
    }
    return [
      {
        id: 'day_' + Date.now() + '_1',
        name: '',
        exercises: [],
        cardios: []
      }
    ];
  });

  const [activeDayIdx, setActiveDayIdx] = useState<number>(0);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<string>('todos');
  const [selectedAnatomicalId, setSelectedAnatomicalId] = useState<string | null>(null);
  const [inspectingExercise, setInspectingExercise] = useState<ExerciseDefinition | null>(null);
  const [isCardioCatalogOpen, setIsCardioCatalogOpen] = useState(false);
  const [cardioSearch, setCardioSearch] = useState('');

  // Estado do Modal de Confirmação / Aviso Personalizado
  const [modalConfig, setModalConfig] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  // Estados e Handlers para Arrasta e Solta (Drag and Drop)
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIdx(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIdx !== index) {
      setDragOverIdx(index);
    }
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === dropIndex) {
      setDraggedIdx(null);
      setDragOverIdx(null);
      return;
    }

    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      const list = [...day.exercises];
      const [movedItem] = list.splice(draggedIdx, 1);
      list.splice(dropIndex, 0, movedItem);
      day.exercises = list;
      copy[activeDayIdx] = day;
      return copy;
    });

    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  const handleDragEnd = () => {
    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  // Suporte a Touch Drag para mobile
  const touchStartY = React.useRef<number | null>(null);
  const touchCurrentIdx = React.useRef<number | null>(null);

  const handleTouchStart = (index: number, e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
    touchCurrentIdx.current = index;
    setDraggedIdx(index);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartY.current === null || touchCurrentIdx.current === null) return;
    const touch = e.touches[0];
    const elem = document.elementFromPoint(touch.clientX, touch.clientY);
    const rowElem = elem?.closest('[data-exercise-idx]');
    if (rowElem) {
      const idxAttr = rowElem.getAttribute('data-exercise-idx');
      if (idxAttr !== null) {
        const targetIndex = parseInt(idxAttr, 10);
        if (!isNaN(targetIndex) && targetIndex !== dragOverIdx) {
          setDragOverIdx(targetIndex);
          return;
        }
      }
    }
    // Fallback por cálculo de altura se elementFromPoint não capturar
    const diff = touch.clientY - touchStartY.current;
    const rowHeight = 85;
    const indexOffset = Math.round(diff / rowHeight);
    const targetIndex = Math.max(0, Math.min((days[activeDayIdx]?.exercises.length || 1) - 1, touchCurrentIdx.current + indexOffset));
    if (targetIndex !== dragOverIdx) {
      setDragOverIdx(targetIndex);
    }
  };

  const handleTouchEnd = () => {
    if (draggedIdx !== null && dragOverIdx !== null && draggedIdx !== dragOverIdx) {
      setDays(prev => {
        const copy = [...prev];
        const day = { ...copy[activeDayIdx] };
        const list = [...day.exercises];
        const [movedItem] = list.splice(draggedIdx, 1);
        list.splice(dragOverIdx, 0, movedItem);
        day.exercises = list;
        copy[activeDayIdx] = day;
        return copy;
      });
    }
    touchStartY.current = null;
    touchCurrentIdx.current = null;
    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  // Helper para buscar definição do exercício
  const getExerciseDef = (id: string): ExerciseDefinition | undefined => {
    return allExercises.find(e => e.id === id);
  };

  // Helper para gerar descrição amigável dos músculos trabalhados
  const getMuscleDescription = (def?: ExerciseDefinition): string => {
    if (!def) return 'Musculatura geral';
    const primary = def.primaryMuscles.map(m => MUSCLE_NAMES[m] || m);
    const secondary = def.secondaryMuscles ? def.secondaryMuscles.map(m => MUSCLE_NAMES[m] || m) : [];
    const combined = [...primary, ...secondary];
    return combined.slice(0, 3).join(' • ');
  };

  const currentDay = days[activeDayIdx] || days[0] || {
    id: 'day_' + Date.now() + '_1',
    name: '',
    exercises: [],
    cardios: []
  };

  // Adicionar novo dia de treino
  const handleAddDay = () => {
    const nextNum = days.length + 1;
    const newDay: RoutineDay = {
      id: 'day_' + Date.now() + '_' + nextNum,
      name: '',
      exercises: [],
      cardios: []
    };
    const updated = [...days, newDay];
    setDays(updated);
    setActiveDayIdx(updated.length - 1);
  };

  // Remover dia atual com confirmação elegante
  const promptDeleteCurrentDay = () => {
    if (days.length <= 1) {
      setModalConfig({
        isOpen: true,
        type: 'warning',
        title: 'Dia Mínimo Obrigatório',
        message: 'A rotina precisa ter pelo menos um dia de treino.',
        confirmText: 'Entendido'
      });
      return;
    }

    setModalConfig({
      isOpen: true,
      type: 'danger',
      title: 'Remover Dia de Treino?',
      message: `Deseja realmente remover o dia "${currentDay.name}"? Todos os exercícios configurados para este dia serão excluídos.`,
      confirmText: 'Remover Dia',
      cancelText: 'Cancelar',
      onConfirm: () => {
        const updated = days.filter((_, i) => i !== activeDayIdx);
        setDays(updated);
        setActiveDayIdx(Math.max(0, activeDayIdx - 1));
      }
    });
  };

  // Alterar nome do dia atual
  const handleUpdateCurrentDayName = (newName: string) => {
    setDays(prev => {
      const copy = [...prev];
      copy[activeDayIdx] = { ...copy[activeDayIdx], name: newName };
      return copy;
    });
  };

  // Alterar séries / repetições / carga de um exercício
  const handleUpdateExerciseConfig = (exIdx: number, field: keyof RoutineExerciseConfig, val: number) => {
    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      const exercises = [...day.exercises];
      exercises[exIdx] = { ...exercises[exIdx], [field]: val };
      day.exercises = exercises;
      copy[activeDayIdx] = day;
      return copy;
    });
  };

  // Helper para obter tuplas de séries independentes para um exercício
  const getExerciseSets = (cfg: RoutineExerciseConfig): RoutineSetTarget[] => {
    if (cfg.sets && cfg.sets.length > 0) {
      return cfg.sets;
    }
    const count = cfg.targetSets || 4;
    return Array.from({ length: count }, (_, i) => ({
      setNumber: i + 1,
      weightKg: cfg.targetWeightKg !== undefined ? cfg.targetWeightKg : 20,
      reps: cfg.targetReps || 10
    }));
  };

  // Alterar carga de uma série específica (uma não afeta a outra)
  const handleUpdateSetWeight = (exIdx: number, sIdx: number, val: string) => {
    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      const exercises = [...day.exercises];
      const cfg = { ...exercises[exIdx] };
      const sets = [...getExerciseSets(cfg)];
      const numVal = val.trim() === '' ? 0 : parseFloat(val);
      sets[sIdx] = {
        ...sets[sIdx],
        weightKg: isNaN(numVal) ? 0 : numVal
      };
      cfg.sets = sets;
      cfg.targetSets = sets.length;
      exercises[exIdx] = cfg;
      day.exercises = exercises;
      copy[activeDayIdx] = day;
      return copy;
    });
  };

  // Alterar repetições de uma série específica (uma não afeta a outra)
  const handleUpdateSetReps = (exIdx: number, sIdx: number, val: string) => {
    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      const exercises = [...day.exercises];
      const cfg = { ...exercises[exIdx] };
      const sets = [...getExerciseSets(cfg)];
      const numVal = val.trim() === '' ? 0 : parseInt(val, 10);
      sets[sIdx] = {
        ...sets[sIdx],
        reps: isNaN(numVal) ? 0 : numVal
      };
      cfg.sets = sets;
      cfg.targetSets = sets.length;
      exercises[exIdx] = cfg;
      day.exercises = exercises;
      copy[activeDayIdx] = day;
      return copy;
    });
  };

  // Adicionar uma nova série (tupla) independente ao exercício
  const handleAddSet = (exIdx: number) => {
    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      const exercises = [...day.exercises];
      const cfg = { ...exercises[exIdx] };
      const sets = [...getExerciseSets(cfg)];
      const lastSet = sets[sets.length - 1];
      const newSet: RoutineSetTarget = {
        setNumber: sets.length + 1,
        weightKg: lastSet ? lastSet.weightKg : (cfg.targetWeightKg ?? 20),
        reps: lastSet ? lastSet.reps : (cfg.targetReps ?? 10)
      };
      sets.push(newSet);
      cfg.sets = sets;
      cfg.targetSets = sets.length;
      exercises[exIdx] = cfg;
      day.exercises = exercises;
      copy[activeDayIdx] = day;
      return copy;
    });
  };

  // Remover uma série (tupla) específica do exercício
  const handleRemoveSet = (exIdx: number, sIdx: number) => {
    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      const exercises = [...day.exercises];
      const cfg = { ...exercises[exIdx] };
      const currentSets = getExerciseSets(cfg);
      if (currentSets.length <= 1) return prev; // Mantém no mínimo 1 série
      const updatedSets = currentSets
        .filter((_, i) => i !== sIdx)
        .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
      cfg.sets = updatedSets;
      cfg.targetSets = updatedSets.length;
      exercises[exIdx] = cfg;
      day.exercises = exercises;
      copy[activeDayIdx] = day;
      return copy;
    });
  };

  // Mover exercício para cima / baixo
  const handleMoveExercise = (exIdx: number, direction: 'up' | 'down') => {
    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      const list = [...day.exercises];
      const targetIdx = direction === 'up' ? exIdx - 1 : exIdx + 1;
      if (targetIdx < 0 || targetIdx >= list.length) return prev;
      const temp = list[exIdx];
      list[exIdx] = list[targetIdx];
      list[targetIdx] = temp;
      day.exercises = list;
      copy[activeDayIdx] = day;
      return copy;
    });
  };

  // Remover exercício do dia com confirmação elegante
  const promptRemoveExercise = (exIdx: number) => {
    const exDef = getExerciseDef(currentDay.exercises[exIdx]?.exerciseId);
    const exName = exDef?.name || 'este exercício';

    setModalConfig({
      isOpen: true,
      type: 'danger',
      title: 'Remover Exercício?',
      message: `Deseja remover "${exName}" do treino "${currentDay.name}"?`,
      confirmText: 'Remover',
      cancelText: 'Cancelar',
      onConfirm: () => {
        setDays(prev => {
          const copy = [...prev];
          const day = { ...copy[activeDayIdx] };
          day.exercises = day.exercises.filter((_, i) => i !== exIdx);
          copy[activeDayIdx] = day;
          return copy;
        });
      }
    });
  };

  // Adicionar exercício selecionado no catálogo
  const handleAddExerciseFromCatalog = (ex: ExerciseDefinition) => {
    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      const alreadyExists = day.exercises.some(e => e.exerciseId === ex.id);
      if (alreadyExists) {
        setModalConfig({
          isOpen: true,
          type: 'warning',
          title: 'Exercício já Adicionado',
          message: `"${ex.name}" já está presente neste dia de treino.`,
          confirmText: 'Entendido'
        });
        return prev;
      }
      const numSets = ex.defaultSets || 4;
      const initialSets: RoutineSetTarget[] = Array.from({ length: numSets }, (_, i) => ({
        setNumber: i + 1,
        weightKg: 20,
        reps: ex.defaultReps || 10
      }));
      day.exercises = [
        ...day.exercises,
        {
          exerciseId: ex.id,
          targetSets: numSets,
          targetReps: ex.defaultReps || 10,
          targetWeightKg: 20,
          restSeconds: 60,
          sets: initialSets
        }
      ];
      copy[activeDayIdx] = day;
      return copy;
    });
    setIsCatalogOpen(false);
  };

  const handleAddCardioToCurrentDay = (cardioDef: CardioDefinition) => {
    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      const currentCardios = day.cardios ? [...day.cardios] : [];
      currentCardios.push({
        cardioId: cardioDef.id,
        name: cardioDef.name,
        durationMinutes: cardioDef.defaultDurationMinutes || 15,
        distanceKm: cardioDef.defaultDistanceKm || 0,
        intensity: cardioDef.defaultIntensity || 'moderado'
      });
      day.cardios = currentCardios;
      copy[activeDayIdx] = day;
      return copy;
    });
    setIsCardioCatalogOpen(false);
  };

  const handleUpdateCardioConfig = (cardioIdx: number, field: 'durationMinutes' | 'intensity' | 'distanceKm', val: any) => {
    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      const currentCardios = [...(day.cardios || [])];
      currentCardios[cardioIdx] = {
        ...currentCardios[cardioIdx],
        [field]: val
      };
      day.cardios = currentCardios;
      copy[activeDayIdx] = day;
      return copy;
    });
  };

  const handleRemoveCardio = (cardioIdx: number) => {
    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      day.cardios = (day.cardios || []).filter((_, i) => i !== cardioIdx);
      copy[activeDayIdx] = day;
      return copy;
    });
  };

  // Salvar alterações com confirmação / feedback elegante
  const handleSaveRoutine = () => {
    const trimmed = routineName.trim();
    if (!trimmed) {
      setModalConfig({
        isOpen: true,
        type: 'warning',
        title: 'Nome Obrigatório',
        message: 'Por favor, informe o nome da rotina antes de salvar.',
        confirmText: 'Entendido'
      });
      return;
    }

    const routineToSave: Routine = {
      id: initialRoutine?.id || 'routine_' + Date.now(),
      name: trimmed,
      description: routineDesc.trim(),
      isActive: initialRoutine ? initialRoutine.isActive : true,
      createdAt: initialRoutine?.createdAt || new Date().toISOString(),
      days: days.map((d, idx) => ({
        ...d,
        name: d.name.trim() || `Treino ${String.fromCharCode(65 + idx)}`
      }))
    };

    AgonStorageService.saveRoutine(routineToSave);
    SupabaseSyncService.pushRoutine(routineToSave);

    setModalConfig({
      isOpen: true,
      type: 'success',
      title: 'Rotina Salva!',
      message: `A rotina "${routineToSave.name}" foi salva com sucesso com todas as suas alterações.`,
      confirmText: 'Continuar',
      onConfirm: () => {
        onSave(routineToSave);
      }
    });
  };

  // Filtro de exercícios no catálogo integrado à biblioteca anatômica 2D
  const filteredCatalog = allExercises.filter(ex => {
    const searchLower = catalogSearch.toLowerCase().trim();
    const matchesSearch = !searchLower ||
      ex.name.toLowerCase().includes(searchLower) ||
      (ex.equipment && ex.equipment.toLowerCase().includes(searchLower)) ||
      ex.primaryMuscles.some(m => (MUSCLE_NAMES[m] || m).toLowerCase().includes(searchLower));

    if (!matchesSearch) return false;

    // Se um membro anatômico 2D estiver selecionado, filtra pelos músculos correspondentes
    if (selectedAnatomicalId) {
      const member = ANATOMICAL_MEMBERS.find(m => m.id === selectedAnatomicalId);
      if (member) {
        const exerciseMuscles = [...ex.primaryMuscles, ...(ex.secondaryMuscles || [])];
        return member.muscleGroups.some(mg => exerciseMuscles.includes(mg));
      }
    }

    const matchesCat = catalogCategory === 'todos' || ex.category === catalogCategory;
    return matchesCat;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '50px' }}>
      {/* 1. Header Fixo com Botão Voltar e Salvar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: '0',
          zIndex: 40,
          backgroundColor: '#0B0C10',
          padding: '12px 0',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
        }}
      >
        <button
          onClick={onCancel}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.88rem',
            fontWeight: 700,
            cursor: 'pointer',
            padding: '6px 0'
          }}
        >
          <ArrowLeft size={18} />
          Voltar
        </button>

        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 800, color: '#FFFFFF' }}>
          {initialRoutine ? 'Editar Rotina' : 'Nova Rotina'}
        </h3>

        <button
          onClick={handleSaveRoutine}
          style={{
            backgroundColor: 'var(--accent-blue)',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '10px',
            padding: '8px 18px',
            fontFamily: 'var(--font-display)',
            fontSize: '0.86rem',
            fontWeight: 800,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            boxShadow: '0 2px 10px rgba(79, 134, 247, 0.4)'
          }}
        >
          <Save size={15} />
          Salvar
        </button>
      </div>

      {/* 2. Informações da Rotina: Design Limpo sem Caixas Pesadas */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', color: '#8E95A5', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '6px' }}>
            Nome da Rotina
          </label>
          <input
            type="text"
            value={routineName}
            onChange={(e) => setRoutineName(e.target.value)}
            placeholder="Ex: ABC Hipertrofia, Push Pull Legs..."
            style={{
              width: '100%',
              backgroundColor: '#141720',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '12px',
              color: '#FFFFFF',
              fontFamily: 'var(--font-display)',
              fontSize: '1.05rem',
              fontWeight: 800,
              padding: '12px 14px',
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', color: '#8E95A5', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '6px' }}>
            Descrição ou Objetivo (Opcional)
          </label>
          <input
            type="text"
            value={routineDesc}
            onChange={(e) => setRoutineDesc(e.target.value)}
            placeholder="Ex: Foco em hipertrofia e força progressiva"
            style={{
              width: '100%',
              backgroundColor: '#141720',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '12px',
              color: 'var(--text-secondary)',
              fontSize: '0.86rem',
              padding: '10px 14px',
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />
        </div>
      </div>

      {/* 3. Seletor de Dias de Treino (Pills Limpos sem Caixas Aninhadas) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.74rem', color: '#8E95A5', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
            Dias de Treino ({days.length})
          </span>
          <button
            type="button"
            onClick={handleAddDay}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--accent-blue)',
              fontFamily: 'var(--font-display)',
              fontSize: '0.80rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer'
            }}
          >
            <Plus size={15} />
            Adicionar Dia
          </button>
        </div>

        <div className="no-scrollbar" style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          {days.map((day, idx) => {
            const isSelected = idx === activeDayIdx;
            return (
              <button
                key={day.id || idx}
                type="button"
                onClick={() => setActiveDayIdx(idx)}
                style={{
                  backgroundColor: isSelected ? 'var(--accent-blue)' : '#181C26',
                  color: '#FFFFFF',
                  border: isSelected ? 'none' : '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: '20px',
                  padding: '8px 18px',
                  fontFamily: 'var(--font-display)',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{day.name.trim() || `Treino ${String.fromCharCode(65 + idx)}`}</span>
                <span style={{ opacity: 0.7, fontSize: '0.72rem' }}>({day.exercises.length})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Seção do Dia Selecionado: Menos Cards, Mais Separação Visual Limpa */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Nome do Treino Selecionado */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingBottom: '8px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
          <label style={{ display: 'block', fontSize: '0.70rem', color: '#FFFFFF', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Nome deste Treino
          </label>
          <input
            type="text"
            value={currentDay.name}
            onChange={(e) => handleUpdateCurrentDayName(e.target.value)}
            placeholder={`Ex: Treino ${String.fromCharCode(65 + activeDayIdx)}, Peito & Tríceps...`}
            style={{
              width: '100%',
              backgroundColor: 'transparent',
              border: 'none',
              color: '#FFFFFF',
              fontFamily: 'var(--font-display)',
              fontSize: '1.15rem',
              fontWeight: 800,
              padding: '4px 0',
              outline: 'none'
            }}
          />
        </div>

        {/* Seção de Exercícios */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{
              fontSize: '0.76rem',
              color: '#FFFFFF',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.6px'
            }}>
              Exercícios ({currentDay.exercises.length})
            </span>
            <button
              type="button"
              onClick={() => setIsCatalogOpen(true)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-blue)',
                fontFamily: 'var(--font-display)',
                fontSize: '0.80rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                cursor: 'pointer'
              }}
            >
              <Plus size={15} />
              Adicionar Exercício
            </button>
          </div>

          {/* Lista Limpa de Exercícios com Reordenação por Setas Grandes na Direita e Arrasta e Solta */}
          {currentDay.exercises.length === 0 ? (
            <div
              onClick={() => setIsCatalogOpen(true)}
              style={{
                textAlign: 'center',
                padding: '24px 12px',
                borderRadius: '10px',
                border: '1px dashed rgba(41, 121, 255, 0.25)',
                color: '#8E95A5',
                fontSize: '0.82rem',
                cursor: 'pointer'
              }}
            >
              Toque para adicionar o primeiro exercício deste treino
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {currentDay.exercises.map((cfg, exIdx) => {
                const def = getExerciseDef(cfg.exerciseId);
                const isDragging = draggedIdx === exIdx;
                const isOver = dragOverIdx === exIdx && !isDragging;
                const exerciseSets = getExerciseSets(cfg);

                return (
                  <div
                    key={cfg.exerciseId + '-' + exIdx}
                    data-exercise-idx={exIdx}
                    draggable
                    onDragStart={(e) => handleDragStart(e, exIdx)}
                    onDragOver={(e) => handleDragOver(e, exIdx)}
                    onDrop={(e) => handleDrop(e, exIdx)}
                    onDragEnd={handleDragEnd}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      padding: '12px 2px 14px',
                      borderBottom: isOver ? '2px solid var(--accent-blue)' : '1px solid rgba(255, 255, 255, 0.07)',
                      backgroundColor: isOver ? 'rgba(41, 121, 255, 0.05)' : isDragging ? 'rgba(255, 255, 255, 0.02)' : 'transparent',
                      opacity: isDragging ? 0.45 : 1,
                      transition: 'all 0.15s ease',
                      position: 'relative'
                    }}
                  >
                    {/* Linha Superior: Alça/Nome e Controles (Info 2D, Setas e Excluir) */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                        {/* Alça de Arrasta e Solta para mobile/touch */}
                        <div
                          onTouchStart={(e) => handleTouchStart(exIdx, e)}
                          onTouchMove={handleTouchMove}
                          onTouchEnd={handleTouchEnd}
                          title="Segure e arraste para alternar a ordem"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'grab',
                            color: isOver ? 'var(--accent-blue)' : '#6C7280',
                            padding: '2px',
                            touchAction: 'none',
                            flexShrink: 0
                          }}
                        >
                          <GripVertical size={18} />
                        </div>

                        <h4 style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '1rem',
                          fontWeight: 800,
                          color: '#FFFFFF',
                          margin: 0,
                          lineHeight: 1.2,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }} title={def?.name || cfg.exerciseId}>
                          {exIdx + 1}. {def?.name || cfg.exerciseId}
                        </h4>
                      </div>

                      {/* Ações da Direita: Ícone I de Informação 2D, Reordenar e Excluir */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                        {/* Ícone de Informação Muscular 2D com Formato Redondo Idêntico ao Treino */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (def) setInspectingExercise(def);
                          }}
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            backgroundColor: 'rgba(41, 121, 255, 0.12)',
                            border: '1px solid rgba(41, 121, 255, 0.35)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--accent-blue)',
                            cursor: 'pointer',
                            padding: 0,
                            flexShrink: 0,
                            transition: 'all 0.15s ease'
                          }}
                          title="Ver trabalho muscular e mapa anatômico 2D deste exercício"
                        >
                          <Info size={16} strokeWidth={2.4} />
                        </button>

                        {/* Setas de Reordenação Compactas */}
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleMoveExercise(exIdx, 'up'); }}
                          disabled={exIdx === 0}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: exIdx === 0 ? '#3A3F4D' : '#8E95A5',
                            cursor: exIdx === 0 ? 'not-allowed' : 'pointer',
                            padding: '2px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                          title="Mover para cima"
                        >
                          <ChevronUp size={18} strokeWidth={2.2} />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleMoveExercise(exIdx, 'down'); }}
                          disabled={exIdx === currentDay.exercises.length - 1}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: exIdx === currentDay.exercises.length - 1 ? '#3A3F4D' : '#8E95A5',
                            cursor: exIdx === currentDay.exercises.length - 1 ? 'not-allowed' : 'pointer',
                            padding: '2px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                          title="Mover para baixo"
                        >
                          <ChevronDown size={18} strokeWidth={2.2} />
                        </button>

                        {/* Botão Excluir */}
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); promptRemoveExercise(exIdx); }}
                          title="Remover exercício"
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#DC2626',
                            padding: '4px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginLeft: '2px'
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    {/* Linha Abaixo do Nome: Quantidade de Séries (Cor Sólida Azul) e Descanso (Aumentado, sem card) */}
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
                        {exerciseSets.length} séries
                      </span>

                      {/* Descanso Aumentado e sem card */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: 'var(--accent-blue)',
                          fontFamily: 'var(--font-display)',
                          fontWeight: 800,
                          fontSize: '0.9rem'
                        }}
                      >
                        <Timer size={16} strokeWidth={2.4} />
                        <input
                          type="number"
                          value={cfg.restSeconds || 60}
                          onChange={(e) => handleUpdateExerciseConfig(exIdx, 'restSeconds', parseInt(e.target.value) || 60)}
                          style={{
                            width: '42px',
                            backgroundColor: 'transparent',
                            border: 'none',
                            borderBottom: '1px dashed var(--accent-blue)',
                            color: 'var(--accent-blue)',
                            fontFamily: 'var(--font-display)',
                            fontWeight: 800,
                            fontSize: '0.9rem',
                            textAlign: 'center',
                            outline: 'none',
                            padding: '0 2px'
                          }}
                          title="Tempo de descanso em segundos"
                        />
                        <span>s descanso</span>
                      </div>
                    </div>

                    {/* Cabeçalho da Tabela de Séries (Idêntico ao Treino) */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '36px minmax(0, 1fr) minmax(0, 1fr) 36px',
                      gap: '8px',
                      fontSize: '0.68rem',
                      color: 'var(--text-secondary)',
                      fontWeight: 800,
                      letterSpacing: '0.4px',
                      textAlign: 'center',
                      padding: '0 4px',
                      alignItems: 'center',
                      marginTop: '4px'
                    }}>
                      <span>SET</span>
                      <span>CARGA (KG)</span>
                      <span>REPS</span>
                      <span></span>
                    </div>

                    {/* Linhas (Tuplas) de Séries Independentes: Quantidade equivalente a séries, e uma não afeta a outra */}
                    <div
                      draggable={false}
                      onDragStart={(e) => e.stopPropagation()}
                      style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}
                    >
                      {exerciseSets.map((s, sIdx) => (
                        <div
                          key={s.setNumber || sIdx}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '36px minmax(0, 1fr) minmax(0, 1fr) 36px',
                            gap: '8px',
                            alignItems: 'center',
                            padding: '2px 0'
                          }}
                        >
                          <span style={{
                            fontFamily: 'var(--font-display)',
                            fontWeight: 800,
                            fontSize: '0.85rem',
                            color: 'var(--text-secondary)',
                            textAlign: 'center'
                          }}>
                            {sIdx + 1}
                          </span>

                          <input
                            type="number"
                            value={s.weightKg !== undefined && s.weightKg !== null ? s.weightKg : ''}
                            onChange={(e) => handleUpdateSetWeight(exIdx, sIdx, e.target.value)}
                            className="set-input"
                            style={{ height: '36px', fontSize: '0.92rem', textAlign: 'center', color: 'var(--accent-blue)' }}
                            placeholder="0"
                            title={`Carga da série ${sIdx + 1} em kg`}
                          />

                          <input
                            type="number"
                            value={s.reps !== undefined && s.reps !== null ? s.reps : ''}
                            onChange={(e) => handleUpdateSetReps(exIdx, sIdx, e.target.value)}
                            className="set-input"
                            style={{ height: '36px', fontSize: '0.92rem', textAlign: 'center' }}
                            placeholder="10"
                            title={`Repetições da série ${sIdx + 1}`}
                          />

                          <button
                            type="button"
                            onClick={() => handleRemoveSet(exIdx, sIdx)}
                            disabled={exerciseSets.length <= 1}
                            title={exerciseSets.length <= 1 ? 'Mínimo de 1 série' : 'Remover esta série'}
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '8px',
                              border: 'none',
                              backgroundColor: 'transparent',
                              color: exerciseSets.length <= 1 ? 'rgba(255, 255, 255, 0.1)' : '#DC2626',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: exerciseSets.length <= 1 ? 'not-allowed' : 'pointer',
                              margin: '0 auto',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Botão + Adicionar Série */}
                    <button
                      type="button"
                      onClick={() => handleAddSet(exIdx)}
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
                        marginTop: '2px',
                        cursor: 'pointer',
                        padding: '4px 0',
                        width: 'fit-content'
                      }}
                    >
                      <Plus size={14} />
                      Adicionar Série
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Seção de Cardio Aeróbico - Mesmo Layout e Design dos Exercícios */}
        <div style={{ marginTop: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', padding: '0 2px' }}>
            <span style={{
              fontSize: '0.76rem',
              color: '#8E95A5',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.6px'
            }}>
              Cardio ({currentDay.cardios?.length || 0})
            </span>
            <button
              type="button"
              onClick={() => setIsCardioCatalogOpen(true)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-green)',
                fontFamily: 'var(--font-display)',
                fontSize: '0.80rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                cursor: 'pointer'
              }}
            >
              <Plus size={15} strokeWidth={2.5} />
              Adicionar Cardio
            </button>
          </div>

          {/* Lista de Cardios com Mesmo Layout e Design do Treino */}
          {(!currentDay.cardios || currentDay.cardios.length === 0) ? (
            <div
              onClick={() => setIsCardioCatalogOpen(true)}
              style={{
                textAlign: 'center',
                padding: '18px 12px',
                borderRadius: '10px',
                border: '1px dashed rgba(0, 230, 118, 0.25)',
                color: '#8E95A5',
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
            >
              Toque para adicionar cardio (Esteira, Bike, Escada, etc.)
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {currentDay.cardios.map((c, cIdx) => (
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
                  {/* Linha Superior: Nome do Cardio no lugar de 'CARDIO AERÓBICO' + Botão Excluir */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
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
                        lineHeight: 1.2,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {currentDay.exercises.length + cIdx + 1}. {c.name}
                      </h4>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveCardio(cIdx)}
                      title="Remover cardio"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#DC2626',
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'opacity 0.15s ease'
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {/* Cabeçalho da Tabela sem a coluna ATIVIDADE, distribuindo perfeitamente os conteúdos */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1.2fr',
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
                  </div>

                  {/* Linha de Inputs de Cardio com Classes set-input Idênticas ao Treino */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1.2fr',
                    gap: '8px',
                    alignItems: 'center'
                  }}>
                    <input
                      type="number"
                      value={c.durationMinutes}
                      onChange={(e) => handleUpdateCardioConfig(cIdx, 'durationMinutes', parseInt(e.target.value) || 0)}
                      className="set-input"
                      style={{ height: '36px', fontSize: '0.92rem', textAlign: 'center' }}
                      placeholder="15"
                      title="Duração em minutos"
                    />

                    <input
                      type="number"
                      step="0.1"
                      value={c.distanceKm !== undefined && c.distanceKm > 0 ? c.distanceKm : ''}
                      onChange={(e) => handleUpdateCardioConfig(cIdx, 'distanceKm', parseFloat(e.target.value) || 0)}
                      className="set-input"
                      style={{ height: '36px', fontSize: '0.92rem', textAlign: 'center' }}
                      placeholder="0.0"
                      title="Distância em km"
                    />

                    <select
                      value={c.intensity}
                      onChange={(e) => handleUpdateCardioConfig(cIdx, 'intensity', e.target.value)}
                      className="set-input"
                      style={{
                        height: '36px',
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                        padding: '0 6px',
                        textTransform: 'capitalize'
                      }}
                      title="Intensidade"
                    >
                      <option value="leve">Leve</option>
                      <option value="moderado">Moderado</option>
                      <option value="intenso">Intenso</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Botão Remover Este Dia de Treino (Invertido: agora no final do dia de treino) */}
        {days.length > 1 && (
          <button
            type="button"
            onClick={promptDeleteCurrentDay}
            title="Excluir este dia de treino"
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
              boxShadow: '0 2px 6px rgba(220, 38, 38, 0.35)',
              marginTop: '20px'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#B91C1C')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#DC2626')}
          >
            <Trash2 size={16} strokeWidth={2.4} />
            REMOVER ESTE DIA DE TREINO
          </button>
        )}
      </div>

      {/* Botão Remover Rotina (Cor Sólida Vermelha sem Transparência) */}
      {initialRoutine && onDelete && (
        <button
          type="button"
          onClick={() => {
            setModalConfig({
              isOpen: true,
              type: 'danger',
              title: 'Remover Rotina?',
              message: `Deseja realmente remover a rotina "${initialRoutine.name}"? Esta ação não poderá ser desfeita.`,
              confirmText: 'Remover Rotina',
              cancelText: 'Cancelar',
              onConfirm: () => {
                onDelete(initialRoutine.id);
              }
            });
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
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
            marginTop: '10px'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#B91C1C')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#DC2626')}
        >
          <Trash2 size={16} />
          REMOVER ESTA ROTINA
        </button>
      )}

      {/* 5. DRAWER / CATÁLOGO FULL DE EXERCÍCIOS COM PREVIEW ANATÔMICO */}
      {isCatalogOpen && (
        <div className="modal-overlay" onClick={() => setIsCatalogOpen(false)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxHeight: '85vh', padding: '20px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 800, color: '#FFFFFF' }}>
                  Catálogo de Exercícios
                </h4>
                <span style={{ fontSize: '0.75rem', color: '#8E95A5' }}>
                  Toque para adicionar ao {currentDay.name}
                </span>
              </div>
              <button
                onClick={() => setIsCatalogOpen(false)}
                style={{ background: 'none', border: 'none', color: '#8E95A5', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Barra de busca */}
            <div style={{ position: 'relative', marginBottom: '12px' }}>
              <Search size={16} color="#8E95A5" style={{ position: 'absolute', left: '12px', top: '14px' }} />
              <input
                type="text"
                placeholder="Buscar exercício..."
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                className="agon-input"
                style={{ paddingLeft: '38px', backgroundColor: '#101218' }}
              />
            </div>

            {/* Seletor Visual de Membros Anatômicos 2D com Imagens Transparentes */}
            <div style={{ marginBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.70rem', color: '#8E95A5', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Filtrar por Músculo (Biblioteca 2D)
                </span>
                {selectedAnatomicalId && (
                  <button
                    type="button"
                    onClick={() => setSelectedAnatomicalId(null)}
                    style={{ background: 'none', border: 'none', color: 'var(--accent-blue)', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                  >
                    Limpar Filtro
                  </button>
                )}
              </div>

              <div className="no-scrollbar" style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '6px' }}>
                {/* Opção Todos */}
                <button
                  type="button"
                  onClick={() => { setSelectedAnatomicalId(null); setCatalogCategory('todos'); }}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minWidth: '70px',
                    height: '84px',
                    backgroundColor: !selectedAnatomicalId && catalogCategory === 'todos' ? 'rgba(41, 121, 255, 0.15)' : '#141722',
                    border: !selectedAnatomicalId && catalogCategory === 'todos' ? '2px solid var(--accent-blue)' : '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    padding: '6px',
                    flexShrink: 0,
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Activity size={20} color="var(--accent-blue)" style={{ marginBottom: '4px' }} />
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: !selectedAnatomicalId && catalogCategory === 'todos' ? '#FFFFFF' : '#8E95A5'
                  }}>
                    Todos
                  </span>
                </button>

                {/* 10 Membros com Imagens 2D da Biblioteca */}
                {ANATOMICAL_MEMBERS.map((member) => {
                  const isSelected = selectedAnatomicalId === member.id;
                  const memberExercisesCount = allExercises.filter(ex => {
                    const exerciseMuscles = [...ex.primaryMuscles, ...(ex.secondaryMuscles || [])];
                    return member.muscleGroups.some(mg => exerciseMuscles.includes(mg));
                  }).length;

                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => {
                        setSelectedAnatomicalId(isSelected ? null : member.id);
                        setCatalogCategory('todos');
                      }}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: '74px',
                        height: '84px',
                        backgroundColor: isSelected ? 'rgba(41, 121, 255, 0.15)' : '#141722',
                        border: isSelected ? '2px solid var(--accent-blue)' : '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: '12px',
                        cursor: 'pointer',
                        padding: '4px',
                        flexShrink: 0,
                        transition: 'all 0.15s ease',
                        position: 'relative'
                      }}
                      title={`${member.name} (${memberExercisesCount} exercícios)`}
                    >
                      <div style={{ height: '46px', width: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <IsolatedMuscleSVG
                          muscleGroups={member.muscleGroups}
                          view={member.view}
                          height={44}
                          isSelected={isSelected}
                        />
                      </div>
                      <span style={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        color: isSelected ? '#FFFFFF' : '#8E95A5',
                        marginTop: '2px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: '68px',
                        textAlign: 'center'
                      }}>
                        {member.name.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Categorias Rápidas Adicionais */}
            <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '6px', marginBottom: '10px' }}>
              {['todos', 'peito', 'costas', 'ombros', 'bracos', 'pernas', 'core'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCatalogCategory(cat);
                    setSelectedAnatomicalId(null);
                  }}
                  style={{
                    backgroundColor: catalogCategory === cat && !selectedAnatomicalId ? 'var(--accent-blue)' : '#161822',
                    color: catalogCategory === cat && !selectedAnatomicalId ? '#FFFFFF' : '#8E95A5',
                    border: 'none',
                    borderRadius: '20px',
                    padding: '4px 12px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Lista do Catálogo com Músculos 2D e Botão de Info 2D + Adicionar */}
            <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '380px', paddingRight: '4px' }}>
              {filteredCatalog.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 10px', color: '#6C7280', fontSize: '0.84rem' }}>
                  Nenhum exercício encontrado para esta busca anatômica.
                </div>
              ) : (
                filteredCatalog.map((ex) => (
                  <div
                    key={ex.id}
                    style={{
                      backgroundColor: '#12141C',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      borderRadius: '12px',
                      padding: '10px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      transition: 'border-color 0.15s ease'
                    }}
                    onClick={() => handleAddExerciseFromCatalog(ex)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                      <div style={{ color: 'var(--accent-blue)', flexShrink: 0 }}>
                        <ExerciseIcon equipment={ex.equipment} category={ex.category} size={20} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#FFFFFF', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {ex.name}
                        </span>
                        <span style={{ fontSize: '0.70rem', color: '#8E95A5', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
                          {getMuscleDescription(ex)}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      {/* Botão I de Informação 2D */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectingExercise(ex);
                        }}
                        title="Ver mapa anatômico 2D deste exercício"
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          backgroundColor: 'rgba(41, 121, 255, 0.12)',
                          border: '1px solid rgba(41, 121, 255, 0.35)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--accent-blue)',
                          cursor: 'pointer',
                          padding: 0
                        }}
                      >
                        <Info size={15} strokeWidth={2.4} />
                      </button>

                      {/* Botão + Adicionar */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddExerciseFromCatalog(ex);
                        }}
                        title="Adicionar ao dia de treino"
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '8px',
                          backgroundColor: 'var(--accent-blue)',
                          border: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#FFFFFF',
                          cursor: 'pointer',
                          padding: 0
                        }}
                      >
                        <Plus size={16} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. MODAL SELETOR DE CARDIOS */}
      {isCardioCatalogOpen && (
        <div className="modal-overlay" onClick={() => setIsCardioCatalogOpen(false)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxHeight: '85vh', padding: '20px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 800, color: '#FFFFFF' }}>
                  Catálogo de Cardios
                </h4>
                <span style={{ fontSize: '0.75rem', color: '#8E95A5' }}>
                  Selecione uma atividade para adicionar ao {currentDay.name}
                </span>
              </div>
              <button
                onClick={() => setIsCardioCatalogOpen(false)}
                style={{ background: 'none', border: 'none', color: '#8E95A5', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Barra de busca de cardio */}
            <div style={{ position: 'relative', marginBottom: '12px' }}>
              <Search size={16} color="#8E95A5" style={{ position: 'absolute', left: '12px', top: '14px' }} />
              <input
                type="text"
                placeholder="Buscar cardio (esteira, bike, escada...)..."
                value={cardioSearch}
                onChange={(e) => setCardioSearch(e.target.value)}
                className="agon-input"
                style={{ paddingLeft: '38px', backgroundColor: '#101218' }}
              />
            </div>

            {/* Lista de Cardios */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', overflowY: 'auto', maxHeight: '55vh', paddingRight: '2px' }}>
              {AgonStorageService.getAllCardios()
                .filter(c => c.name.toLowerCase().includes(cardioSearch.toLowerCase()))
                .map((cDef) => (
                  <div
                    key={cDef.id}
                    onClick={() => handleAddCardioToCurrentDay(cDef)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: '#161922',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      borderRadius: '10px',
                      padding: '12px 14px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--accent-green)';
                      e.currentTarget.style.backgroundColor = '#1D222E';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.06)';
                      e.currentTarget.style.backgroundColor = '#161922';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(0, 230, 118, 0.12)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--accent-green)',
                        flexShrink: 0
                      }}>
                        <CardioIcon type={cDef.id} name={cDef.name} size={18} color="var(--accent-green)" />
                      </div>
                      <div>
                        <span style={{ display: 'block', fontWeight: 700, fontSize: '0.88rem', color: '#FFFFFF' }}>
                          {cDef.name}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: '#8E95A5', textTransform: 'capitalize' }}>
                          Padrão: {cDef.defaultDurationMinutes} min{cDef.defaultDistanceKm ? ` • ${cDef.defaultDistanceKm} km` : ''} • Intensidade {cDef.defaultIntensity}
                        </span>
                      </div>
                    </div>

                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(0, 230, 118, 0.12)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--accent-green)'
                    }}>
                      <Plus size={16} strokeWidth={2.5} />
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Inspecionar Anatomia 2D */}
      {inspectingExercise && (
        <ExerciseMuscleModal
          exercise={inspectingExercise}
          onClose={() => setInspectingExercise(null)}
          onSelect={(ex) => {
            handleAddExerciseFromCatalog(ex);
            setInspectingExercise(null);
          }}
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
