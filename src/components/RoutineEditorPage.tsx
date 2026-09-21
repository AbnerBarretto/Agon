import React, { useState } from 'react';
import type { Routine, RoutineDay, ExerciseDefinition, RoutineExerciseConfig, MuscleGroup } from '../types';
import { AgonStorageService } from '../services/storage';
import { ExerciseIcon } from './ExerciseIcon';
import { ExerciseMuscleModal } from './ExerciseMuscleModal';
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
  GripVertical
} from 'lucide-react';
import { AgonConfirmModal, type AgonModalState } from './AgonConfirmModal';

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
        name: 'Peito & Tríceps Total',
        exercises: [
          { exerciseId: 'supino-reto-barra', targetSets: 4, targetReps: 10, targetWeightKg: 60, restSeconds: 60 },
          { exerciseId: 'supino-inclinado-halteres', targetSets: 4, targetReps: 10, targetWeightKg: 24, restSeconds: 60 }
        ],
        cardios: []
      },
      {
        id: 'day_' + Date.now() + '_2',
        name: 'Costas & Bíceps Power',
        exercises: [
          { exerciseId: 'puxada-alta-frontal', targetSets: 4, targetReps: 10, targetWeightKg: 55, restSeconds: 60 }
        ],
        cardios: []
      }
    ];
  });

  const [activeDayIdx, setActiveDayIdx] = useState<number>(0);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<string>('todos');
  const [inspectingExercise, setInspectingExercise] = useState<ExerciseDefinition | null>(null);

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

  const currentDay = days[activeDayIdx] || days[0];

  // Adicionar novo dia de treino
  const handleAddDay = () => {
    const nextNum = days.length + 1;
    const newDay: RoutineDay = {
      id: 'day_' + Date.now() + '_' + nextNum,
      name: `Treino ${nextNum} - Novo Dia`,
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
      day.exercises = [
        ...day.exercises,
        {
          exerciseId: ex.id,
          targetSets: ex.defaultSets || 4,
          targetReps: ex.defaultReps || 10,
          targetWeightKg: 20,
          restSeconds: 60
        }
      ];
      copy[activeDayIdx] = day;
      return copy;
    });
    setIsCatalogOpen(false);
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
      days: days.map(d => ({
        ...d,
        name: d.name.trim() || 'Treino'
      }))
    };

    AgonStorageService.saveRoutine(routineToSave);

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

  // Filtro de exercícios no catálogo
  const filteredCatalog = allExercises.filter(ex => {
    const matchesSearch = ex.name.toLowerCase().includes(catalogSearch.toLowerCase());
    const matchesCat = catalogCategory === 'todos' || ex.category === catalogCategory;
    return matchesSearch && matchesCat;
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
                <span>{day.name.trim() || `Dia ${idx + 1}`}</span>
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
          <label style={{ display: 'block', fontSize: '0.70rem', color: '#8E95A5', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Nome deste Treino
          </label>
          <input
            type="text"
            value={currentDay.name}
            onChange={(e) => handleUpdateCurrentDayName(e.target.value)}
            placeholder="Ex: Peito & Tríceps Total"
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

        {/* Botão Remover Dia Abaixo do Nome do Treino com Tamanho Maior */}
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
              marginTop: '-4px'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#B91C1C')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#DC2626')}
          >
            <Trash2 size={16} strokeWidth={2.4} />
            REMOVER ESTE DIA DE TREINO
          </button>
        )}

        {/* Seção de Exercícios */}
        <div>
          <span style={{ 
            fontSize: '0.76rem', 
            color: '#8E95A5', 
            fontWeight: 800, 
            textTransform: 'uppercase', 
            letterSpacing: '0.6px',
            display: 'block',
            marginBottom: '10px'
          }}>
            Exercícios ({currentDay.exercises.length})
          </span>

          {/* Botão + ADICIONAR EXERCÍCIO Centralizado Abaixo de Exercícios, Formato Treino Rápido */}
          <button
            type="button"
            onClick={() => setIsCatalogOpen(true)}
            className="btn-quick-workout"
            style={{
              width: '100%',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            <Plus size={18} strokeWidth={2.5} />
            ADICIONAR EXERCÍCIO
          </button>

          {/* Lista Limpa de Exercícios com Reordenação por Setas Grandes na Direita e Arrasta e Solta */}
          {currentDay.exercises.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 10px', color: '#6C7280', fontSize: '0.84rem' }}>
              Nenhum exercício neste dia ainda. Toque em "ADICIONAR EXERCÍCIO" para começar.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {currentDay.exercises.map((cfg, exIdx) => {
                const def = getExerciseDef(cfg.exerciseId);
                const muscleDesc = getMuscleDescription(def);
                const isDragging = draggedIdx === exIdx;
                const isOver = dragOverIdx === exIdx && !isDragging;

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
                      padding: '12px 10px',
                      borderRadius: '12px',
                      border: isOver 
                        ? '2px solid var(--accent-blue)' 
                        : isDragging
                          ? '2px dashed rgba(255, 255, 255, 0.2)'
                          : '1px solid rgba(255, 255, 255, 0.08)',
                      backgroundColor: isOver 
                        ? 'rgba(79, 134, 247, 0.08)' 
                        : isDragging 
                          ? 'rgba(255, 255, 255, 0.03)' 
                          : '#11141C',
                      opacity: isDragging ? 0.45 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      transition: 'border-color 0.15s ease, background-color 0.15s ease, opacity 0.15s ease',
                      position: 'relative'
                    }}
                  >
                    {/* Alça de Arrasta e Solta (Drag Handle) na Esquerda */}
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
                        padding: '4px 2px',
                        touchAction: 'none',
                        flexShrink: 0
                      }}
                    >
                      <GripVertical size={18} />
                    </div>

                    {/* Ícone do Exercício */}
                    <div style={{ color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <ExerciseIcon equipment={def?.equipment} category={def?.category} size={20} />
                    </div>

                    {/* Bloco Central: Informações + Inputs */}
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {/* Título e Músculo Trabalhado + Ações Rápidas (Mapa 2D e Excluir) */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <h4 style={{ 
                            fontFamily: 'var(--font-display)', 
                            fontSize: '0.94rem', 
                            fontWeight: 800, 
                            color: '#FFFFFF', 
                            margin: 0,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            {exIdx + 1}. {def?.name || cfg.exerciseId}
                          </h4>
                          <span style={{ 
                            fontSize: '0.72rem', 
                            color: '#8E95A5', 
                            marginTop: '2px', 
                            display: 'block',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            {muscleDesc}
                          </span>
                        </div>

                        {/* Botões Rápidos: Mapa Anatômico 2D e Excluir */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                          {def && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setInspectingExercise(def); }}
                              title="Ver mapa anatômico 2D"
                              style={{ 
                                background: 'none', 
                                border: 'none', 
                                color: '#8E95A5', 
                                padding: '6px', 
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              <Activity size={17} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); promptRemoveExercise(exIdx); }}
                            title="Remover exercício"
                            style={{ 
                              background: 'none', 
                              border: 'none', 
                              color: '#DC2626', 
                              padding: '6px', 
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>

                      {/* Parâmetros Séries / Reps / Kg Inline Alinhados Horizontalmente */}
                      <div 
                        draggable={false}
                        onDragStart={(e) => e.stopPropagation()}
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '8px', 
                          flexWrap: 'nowrap',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                          <span style={{ fontSize: '0.72rem', color: '#8E95A5', fontWeight: 700 }}>Séries:</span>
                          <input
                            type="number"
                            value={cfg.targetSets}
                            onChange={(e) => handleUpdateExerciseConfig(exIdx, 'targetSets', parseInt(e.target.value) || 1)}
                            style={{
                              width: '38px',
                              height: '28px',
                              backgroundColor: '#181C26',
                              border: '1px solid rgba(255,255,255,0.1)',
                              borderRadius: '6px',
                              color: '#FFFFFF',
                              textAlign: 'center',
                              fontWeight: 800,
                              fontSize: '0.82rem',
                              outline: 'none'
                            }}
                          />
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                          <span style={{ fontSize: '0.72rem', color: '#8E95A5', fontWeight: 700 }}>Reps:</span>
                          <input
                            type="number"
                            value={cfg.targetReps}
                            onChange={(e) => handleUpdateExerciseConfig(exIdx, 'targetReps', parseInt(e.target.value) || 1)}
                            style={{
                              width: '38px',
                              height: '28px',
                              backgroundColor: '#181C26',
                              border: '1px solid rgba(255,255,255,0.1)',
                              borderRadius: '6px',
                              color: '#FFFFFF',
                              textAlign: 'center',
                              fontWeight: 800,
                              fontSize: '0.82rem',
                              outline: 'none'
                            }}
                          />
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                          <span style={{ fontSize: '0.72rem', color: '#8E95A5', fontWeight: 700 }}>Kg:</span>
                          <input
                            type="number"
                            value={cfg.targetWeightKg || 0}
                            onChange={(e) => handleUpdateExerciseConfig(exIdx, 'targetWeightKg', parseFloat(e.target.value) || 0)}
                            style={{
                              width: '44px',
                              height: '28px',
                              backgroundColor: '#181C26',
                              border: '1px solid rgba(79, 134, 247, 0.35)',
                              borderRadius: '6px',
                              color: 'var(--accent-blue)',
                              textAlign: 'center',
                              fontWeight: 800,
                              fontSize: '0.82rem',
                              outline: 'none'
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Setas na Lateral Direita com Tamanho Reduzido para Manter Alinhamento Horizontal */}
                    <div 
                      draggable={false}
                      onDragStart={(e) => e.stopPropagation()}
                      style={{ 
                        display: 'flex', 
                        flexDirection: 'column', 
                        gap: '4px', 
                        flexShrink: 0,
                        marginLeft: '2px'
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleMoveExercise(exIdx, 'up'); }}
                        disabled={exIdx === 0}
                        style={{
                          width: '28px',
                          height: '24px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: exIdx === 0 ? 'rgba(255, 255, 255, 0.02)' : '#1F2432',
                          border: '1px solid',
                          borderColor: exIdx === 0 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.15)',
                          borderRadius: '6px',
                          color: exIdx === 0 ? '#3B4150' : '#FFFFFF',
                          cursor: exIdx === 0 ? 'not-allowed' : 'pointer',
                          transition: 'all 0.15s ease',
                          padding: 0
                        }}
                        title="Mover para cima"
                      >
                        <ChevronUp size={16} strokeWidth={2.4} />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleMoveExercise(exIdx, 'down'); }}
                        disabled={exIdx === currentDay.exercises.length - 1}
                        style={{
                          width: '28px',
                          height: '24px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: exIdx === currentDay.exercises.length - 1 ? 'rgba(255, 255, 255, 0.02)' : '#1F2432',
                          border: '1px solid',
                          borderColor: exIdx === currentDay.exercises.length - 1 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.15)',
                          borderRadius: '6px',
                          color: exIdx === currentDay.exercises.length - 1 ? '#3B4150' : '#FFFFFF',
                          cursor: exIdx === currentDay.exercises.length - 1 ? 'not-allowed' : 'pointer',
                          transition: 'all 0.15s ease',
                          padding: 0
                        }}
                        title="Mover para baixo"
                      >
                        <ChevronDown size={16} strokeWidth={2.4} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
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

            {/* Categorias de Músculos */}
            <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '10px' }}>
              {['todos', 'peito', 'costas', 'ombros', 'bracos', 'pernas', 'core'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatalogCategory(cat)}
                  style={{
                    backgroundColor: catalogCategory === cat ? 'var(--accent-blue)' : '#161822',
                    color: catalogCategory === cat ? '#FFFFFF' : '#8E95A5',
                    border: 'none',
                    borderRadius: '20px',
                    padding: '5px 12px',
                    fontSize: '0.75rem',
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

            {/* Lista do catálogo com Músculos 2D */}
            <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '420px', paddingRight: '4px' }}>
              {filteredCatalog.map((ex) => (
                <div
                  key={ex.id}
                  style={{
                    backgroundColor: '#12141C',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer'
                  }}
                  onClick={() => handleAddExerciseFromCatalog(ex)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ color: 'var(--accent-blue)' }}>
                      <ExerciseIcon equipment={ex.equipment} category={ex.category} size={18} />
                    </div>
                    <div>
                      <span style={{ fontWeight: 800, fontSize: '0.86rem', color: '#FFFFFF', display: 'block' }}>
                        {ex.name}
                      </span>
                      <span style={{ fontSize: '0.70rem', color: '#8E95A5' }}>
                        {getMuscleDescription(ex)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setInspectingExercise(ex);
                    }}
                    title="Ver mapa anatômico"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--accent-blue)',
                      padding: '6px',
                      cursor: 'pointer'
                    }}
                  >
                    <Activity size={16} />
                  </button>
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
