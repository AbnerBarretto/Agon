import React, { useState } from 'react';
import type { Routine, RoutineDay, ExerciseDefinition, RoutineExerciseConfig, MuscleGroup } from '../types';
import { AgonStorageService } from '../services/storage';
import { ExerciseMuscleModal } from './ExerciseMuscleModal';
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  ChevronUp, 
  ChevronDown, 
  Search, 
  Activity, 
  X,
  Check
} from 'lucide-react';
import { AgonConfirmModal, type AgonModalState } from './AgonConfirmModal';
import { useHistoryLayer } from '../utils/historyStack';
import { useI18n } from '../i18n';

interface RoutineEditorPageProps {
  initialRoutine?: Routine | null;
  onSave: (routine: Routine) => void;
  onCancel: () => void;
  onDelete?: (routineId: string) => void;
}

const MUSCLE_NAMES: Record<MuscleGroup, string> = {
  chest: 'Peitoral',
  front_delts: 'Deltoide Anterior',
  side_delts: 'Deltoide Lateral',
  rear_delts: 'Deltoide Posterior',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  forearms: 'Antebraços',
  abs: 'Abdômen',
  obliques: 'Oblíquos',
  traps: 'Trapézio',
  lats: 'Costas',
  lower_back: 'Lombar',
  glutes: 'Glúteos',
  quads: 'Quadríceps',
  hamstrings: 'Posterior',
  calves: 'Panturrilhas'
};

const CATEGORY_TO_MUSCLE: Record<ExerciseDefinition['category'], MuscleGroup[]> = {
  peito: ['chest', 'triceps'],
  costas: ['lats', 'traps'],
  ombros: ['front_delts', 'side_delts'],
  bracos: ['biceps', 'triceps'],
  pernas: ['quads', 'hamstrings', 'glutes'],
  core: ['abs', 'obliques']
};

export const RoutineEditorPage: React.FC<RoutineEditorPageProps> = ({
  initialRoutine,
  onSave,
  onCancel
}) => {
  const { t, getCatalogName } = useI18n();
  const [allExercises, setAllExercises] = useState<ExerciseDefinition[]>(() => AgonStorageService.getAllExercises());

  const [routineName, setRoutineName] = useState(initialRoutine?.name || '');
  const [routineDesc, setRoutineDesc] = useState(initialRoutine?.description || '');
  const [days, setDays] = useState<RoutineDay[]>(() => {
    if (initialRoutine && initialRoutine.days.length > 0) {
      return JSON.parse(JSON.stringify(initialRoutine.days));
    }
    return [
      {
        id: 'day_' + Date.now() + '_1',
        name: 'Peito e Tríceps',
        exercises: [
          { exerciseId: 'supino-reto-barra', targetSets: 4, targetReps: 10, targetWeightKg: 60, restSeconds: 60 },
          { exerciseId: 'supino-inclinado-halteres', targetSets: 3, targetReps: 10, targetWeightKg: 22, restSeconds: 60 }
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

  useHistoryLayer(true, onCancel, 'routine-editor');
  useHistoryLayer(isCatalogOpen, () => setIsCatalogOpen(false), 'exercise-catalog-modal');

  // Criação rápida de exercício personalizado
  const [isCreatingCustomEx, setIsCreatingCustomEx] = useState(false);
  const [customExName, setCustomExName] = useState('');
  const [customExCategory, setCustomExCategory] = useState<ExerciseDefinition['category']>('peito');

  const [modalConfig, setModalConfig] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  const currentDay: RoutineDay = days[activeDayIdx] || days[0];

  const getExerciseDef = (id: string): ExerciseDefinition | undefined => {
    return allExercises.find(e => e.id === id);
  };

  const getMuscleDescription = (def?: ExerciseDefinition): string => {
    if (!def) return t('common.muscles.general');
    const primary = def.primaryMuscles.map(m => t(`common.muscles.${m}` as const) || MUSCLE_NAMES[m] || m);
    return primary.slice(0, 2).join(' • ');
  };

  const handleAddDay = () => {
    const nextNumber = days.length + 1;
    const newDay: RoutineDay = {
      id: 'day_' + Date.now() + '_' + nextNumber,
      name: t('routines.editor.dayPrefix', { letter: String.fromCharCode(64 + Math.min(nextNumber, 26)) }),
      exercises: [],
      cardios: []
    };
    const nextDays = [...days, newDay];
    setDays(nextDays);
    setActiveDayIdx(nextDays.length - 1);
  };

  const handleDeleteCurrentDay = () => {
    if (days.length <= 1) return;
    setModalConfig({
      isOpen: true,
      type: 'danger',
      title: t('routines.editor.removeDayTitle'),
      message: t('routines.editor.removeDayMsg', {
        name: currentDay.name || t('routines.editor.dayFallback', { num: activeDayIdx + 1 })
      }),
      confirmText: t('routines.editor.removeDayBtn'),
      cancelText: t('common.actions.cancel'),
      onConfirm: () => {
        const nextDays = days.filter((_, i) => i !== activeDayIdx);
        setDays(nextDays);
        setActiveDayIdx(Math.max(0, activeDayIdx - 1));
      }
    });
  };

  const handleUpdateCurrentDayName = (newName: string) => {
    setDays(prev => {
      const copy = [...prev];
      copy[activeDayIdx] = { ...copy[activeDayIdx], name: newName };
      return copy;
    });
  };

  const handleAddExerciseToDay = (ex: ExerciseDefinition) => {
    const lastPerf = AgonStorageService.getLastExercisePerformance(ex.id);
    const newConfig: RoutineExerciseConfig = {
      exerciseId: ex.id,
      targetSets: ex.defaultSets || 3,
      targetReps: lastPerf ? lastPerf.bestReps : (ex.defaultReps || 10),
      targetWeightKg: lastPerf ? lastPerf.bestWeightKg : 20,
      restSeconds: 60
    };

    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      day.exercises = [...day.exercises, newConfig];
      copy[activeDayIdx] = day;
      return copy;
    });
  };

  const handleCreateCustomExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customExName.trim()) return;

    const created = AgonStorageService.addCustomExercise({
      name: customExName.trim(),
      category: customExCategory,
      primaryMuscles: CATEGORY_TO_MUSCLE[customExCategory] || ['chest'],
      defaultSets: 3,
      defaultReps: 10
    });

    setAllExercises(AgonStorageService.getAllExercises());
    handleAddExerciseToDay(created);
    setCustomExName('');
    setIsCreatingCustomEx(false);
    setIsCatalogOpen(false);
  };

  const handleRemoveExercise = (exIndex: number) => {
    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      day.exercises = day.exercises.filter((_, i) => i !== exIndex);
      copy[activeDayIdx] = day;
      return copy;
    });
  };

  const handleMoveExercise = (exIndex: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? exIndex - 1 : exIndex + 1;
    if (targetIdx < 0 || targetIdx >= currentDay.exercises.length) return;

    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      const list = [...day.exercises];
      const [moved] = list.splice(exIndex, 1);
      list.splice(targetIdx, 0, moved);
      day.exercises = list;
      copy[activeDayIdx] = day;
      return copy;
    });
  };

  const handleUpdateExerciseField = (
    exIndex: number,
    field: keyof RoutineExerciseConfig,
    value: number
  ) => {
    setDays(prev => {
      const copy = [...prev];
      const day = { ...copy[activeDayIdx] };
      const list = [...day.exercises];
      list[exIndex] = { ...list[exIndex], [field]: value };
      day.exercises = list;
      copy[activeDayIdx] = day;
      return copy;
    });
  };

  const handleSaveRoutine = () => {
    if (!routineName.trim()) {
      setModalConfig({
        isOpen: true,
        type: 'warning',
        title: t('routines.editor.nameRequiredTitle'),
        message: t('routines.editor.nameRequiredMsg'),
        confirmText: t('common.actions.gotIt')
      });
      return;
    }

    const saved: Routine = {
      id: initialRoutine?.id || 'routine_' + Date.now(),
      name: routineName.trim(),
      description: routineDesc.trim() || undefined,
      days,
      isActive: initialRoutine ? initialRoutine.isActive : true,
      createdAt: initialRoutine?.createdAt || new Date().toISOString()
    };

    AgonStorageService.saveRoutine(saved);
    onSave(saved);
  };

  const filteredCatalog = allExercises.filter(ex => {
    const matchesCategory = catalogCategory === 'todos' || ex.category === catalogCategory;
    const localized = getCatalogName(ex.id, ex.name).toLowerCase();
    const matchesSearch = !catalogSearch.trim() ||
      ex.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      localized.includes(catalogSearch.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const categories: Array<{ id: string; label: string }> = [
    { id: 'todos', label: t('common.categories.all') },
    { id: 'peito', label: t('common.categories.peito') },
    { id: 'costas', label: t('common.categories.costas') },
    { id: 'pernas', label: t('common.categories.pernas') },
    { id: 'ombros', label: t('common.categories.ombros') },
    { id: 'bracos', label: t('common.categories.bracos') },
    { id: 'core', label: t('common.categories.core') }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', paddingBottom: '40px' }}>
      {/* 1. Barra Superior do Editor */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: '14px',
        borderBottom: '1px solid var(--divider)'
      }}>
        <button
          type="button"
          onClick={onCancel}
          className="btn-ghost"
          style={{ padding: '6px 8px', marginLeft: '-8px' }}
        >
          <ArrowLeft size={18} />
          <span>{t('common.actions.back')}</span>
        </button>

        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem' }}>
          {initialRoutine ? t('routines.editor.editTitle') : t('routines.editor.newTitle')}
        </span>

        <button
          type="button"
          onClick={handleSaveRoutine}
          className="btn-primary"
          style={{ width: 'auto', padding: '9px 18px', fontSize: '0.86rem', borderRadius: '999px' }}
        >
          <Check size={16} strokeWidth={2.5} />
          <span>{t('common.actions.save')}</span>
        </button>
      </div>

      {/* 2. Identificação da Ficha */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
            {t('routines.editor.routineNameLabel')}
          </label>
          <input
            type="text"
            value={routineName}
            onChange={(e) => setRoutineName(e.target.value)}
            placeholder={t('routines.editor.routineNamePlaceholder')}
            className="agon-input"
            style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.05rem' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
            {t('routines.editor.routineDescLabel')}
          </label>
          <input
            type="text"
            value={routineDesc}
            onChange={(e) => setRoutineDesc(e.target.value)}
            placeholder={t('routines.editor.routineDescPlaceholder')}
            className="agon-input"
          />
        </div>
      </section>

      {/* 3. Navegação de Dias da Ficha */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="section-label" style={{ margin: 0 }}>
            {t('routines.editor.daysCount', { count: days.length })}
          </span>
          <button
            type="button"
            onClick={handleAddDay}
            className="btn-ghost"
            style={{ fontSize: '0.82rem', padding: '4px 10px', color: 'var(--text-primary)' }}
          >
            <Plus size={15} />
            <span>{t('routines.editor.newDayBtn')}</span>
          </button>
        </div>

        <div className="no-scrollbar" style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '2px' }}>
          {days.map((day, idx) => {
            const isSelected = idx === activeDayIdx;
            return (
              <button
                key={day.id || idx}
                type="button"
                onClick={() => setActiveDayIdx(idx)}
                style={{
                  backgroundColor: isSelected ? 'var(--accent-primary)' : 'var(--bg-surface)',
                  color: isSelected ? 'var(--accent-contrast)' : 'var(--text-primary)',
                  border: 'none',
                  borderRadius: '999px',
                  padding: '9px 18px',
                  fontFamily: 'var(--font-display)',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{day.name.trim() || `Dia ${idx + 1}`}</span>
                <span style={{ opacity: 0.65, fontSize: '0.74rem' }}>({day.exercises.length})</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Editor do Dia Selecionado */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '12px',
          paddingBottom: '12px',
          borderBottom: '1px solid var(--divider)'
        }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '2px' }}>
              {t('routines.editor.dayTitleLabel', { num: activeDayIdx + 1 })}
            </label>
            <input
              type="text"
              value={currentDay.name}
              onChange={(e) => handleUpdateCurrentDayName(e.target.value)}
              placeholder={t('routines.editor.dayTitlePlaceholder')}
              style={{
                width: '100%',
                backgroundColor: 'transparent',
                border: 'none',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-display)',
                fontSize: '1.35rem',
                fontWeight: 800,
                outline: 'none'
              }}
            />
          </div>

          {days.length > 1 && (
            <button
              type="button"
              onClick={handleDeleteCurrentDay}
              className="btn-ghost"
              style={{ color: 'var(--text-muted)', fontSize: '0.78rem', padding: '6px 10px' }}
              title={t('routines.editor.removeDayBtn')}
            >
              <Trash2 size={15} />
              <span>{t('routines.editor.removeDayBtn')}</span>
            </button>
          )}
        </div>

        {/* Lista de Exercícios do Dia */}
        {currentDay.exercises.length === 0 ? (
          <div className="surface-block" style={{ textAlign: 'center', padding: '32px 20px' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '16px' }}>
              {t('routines.editor.emptyDayMsg')}
            </p>
            <button
              type="button"
              onClick={() => setIsCatalogOpen(true)}
              className="btn-primary"
            >
              <Plus size={18} />
              <span>{t('routines.editor.addExerciseBtn')}</span>
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {currentDay.exercises.map((cfg, exIdx) => {
              const def = getExerciseDef(cfg.exerciseId);
              return (
                <div
                  key={cfg.exerciseId + '-' + exIdx}
                  className="surface-block"
                  style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}
                >
                  {/* Linha 1: Nome + Reordenação e Ações */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className="tabular-nums" style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                          0{exIdx + 1}
                        </span>
                        <h4 style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '1rem',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {def ? getCatalogName(def.id, def.name) : cfg.exerciseId}
                        </h4>
                      </div>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', display: 'block', marginTop: '2px' }}>
                        {getMuscleDescription(def)}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0 }}>
                      {def && (
                        <button
                          type="button"
                          onClick={() => setInspectingExercise(def)}
                          className="btn-ghost"
                          style={{ padding: '6px' }}
                          title={t('routines.editor.viewMusclesTitle')}
                        >
                          <Activity size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleMoveExercise(exIdx, 'up')}
                        disabled={exIdx === 0}
                        className="btn-ghost"
                        style={{ padding: '6px', opacity: exIdx === 0 ? 0.25 : 1 }}
                        title={t('routines.editor.moveUpTitle')}
                      >
                        <ChevronUp size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveExercise(exIdx, 'down')}
                        disabled={exIdx === currentDay.exercises.length - 1}
                        className="btn-ghost"
                        style={{ padding: '6px', opacity: exIdx === currentDay.exercises.length - 1 ? 0.25 : 1 }}
                        title={t('routines.editor.moveDownTitle')}
                      >
                        <ChevronDown size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveExercise(exIdx)}
                        className="btn-ghost"
                        style={{ padding: '6px', color: 'var(--text-muted)' }}
                        title={t('routines.editor.removeExerciseTitle')}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Linha 2: Meta de Séries, Reps, Carga Inicial e Descanso */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                    <div>
                      <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px', textAlign: 'center' }}>
                        {t('routines.editor.setsLabel')}
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={cfg.targetSets}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => handleUpdateExerciseField(exIdx, 'targetSets', Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className="set-input"
                        style={{ padding: '8px 4px', fontSize: '0.92rem' }}
                      />
                    </div>

                    <div>
                      <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px', textAlign: 'center' }}>
                        {t('routines.editor.repsLabel')}
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={cfg.targetReps}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => handleUpdateExerciseField(exIdx, 'targetReps', Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className="set-input"
                        style={{ padding: '8px 4px', fontSize: '0.92rem' }}
                      />
                    </div>

                    <div>
                      <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px', textAlign: 'center' }}>
                        {t('routines.editor.weightLabel')}
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        value={(cfg.targetWeightKg ?? 20) === 0 ? '' : (cfg.targetWeightKg ?? 20)}
                        placeholder="0"
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) =>
                          handleUpdateExerciseField(
                            exIdx,
                            'targetWeightKg',
                            e.target.value === '' ? 0 : Math.max(0, parseFloat(e.target.value) || 0)
                          )
                        }
                        className="set-input"
                        style={{ padding: '8px 4px', fontSize: '0.92rem' }}
                      />
                    </div>

                    <div>
                      <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px', textAlign: 'center' }}>
                        {t('routines.editor.restLabel')}
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={cfg.restSeconds ?? 60}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => handleUpdateExerciseField(exIdx, 'restSeconds', Math.max(10, parseInt(e.target.value, 10) || 60))}
                        className="set-input"
                        style={{ padding: '8px 4px', fontSize: '0.92rem' }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => setIsCatalogOpen(true)}
              className="btn-secondary"
              style={{ width: '100%', marginTop: '4px' }}
            >
              <Plus size={18} />
              <span>{t('routines.editor.addExerciseToDayBtn')}</span>
            </button>
          </div>
        )}
      </section>

      {/* Modal do Catálogo de Exercícios */}
      {isCatalogOpen && (
        <div className="modal-overlay" onClick={() => setIsCatalogOpen(false)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '520px', maxHeight: '88vh', display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800 }}>
                {t('routines.editor.catalogTitle')}
              </h3>
              <button onClick={() => setIsCatalogOpen(false)} className="icon-btn" style={{ width: '34px', height: '34px' }}>
                <X size={18} />
              </button>
            </div>

            {/* Busca Instantânea */}
            <div style={{ position: 'relative' }}>
              <Search size={17} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder={t('routines.editor.searchPlaceholder')}
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                className="agon-input"
                style={{ paddingLeft: '40px' }}
              />
            </div>

            {/* Filtro de Grupos */}
            <div className="no-scrollbar" style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '2px', flexShrink: 0 }}>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCatalogCategory(cat.id)}
                  style={{
                    backgroundColor: catalogCategory === cat.id ? 'var(--accent-primary)' : 'var(--bg-surface)',
                    color: catalogCategory === cat.id ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                    border: 'none',
                    borderRadius: '999px',
                    padding: '7px 14px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Formulário de Exercício Personalizado */}
            {isCreatingCustomEx ? (
              <form onSubmit={handleCreateCustomExercise} className="surface-block" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <strong style={{ fontSize: '0.88rem' }}>{t('routines.editor.customFormTitle')}</strong>
                <input
                  type="text"
                  placeholder={t('routines.editor.customNamePlaceholder')}
                  value={customExName}
                  onChange={(e) => setCustomExName(e.target.value)}
                  className="agon-input"
                  autoFocus
                />
                <select
                  value={customExCategory}
                  onChange={(e) => setCustomExCategory(e.target.value as ExerciseDefinition['category'])}
                  className="agon-input"
                >
                  <option value="peito">{t('common.categories.peito')}</option>
                  <option value="costas">{t('common.categories.costas')}</option>
                  <option value="pernas">{t('common.categories.pernas')}</option>
                  <option value="ombros">{t('common.categories.ombros')}</option>
                  <option value="bracos">{t('common.categories.bracos')}</option>
                  <option value="core">{t('common.categories.coreFull')}</option>
                </select>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit" className="btn-primary" style={{ padding: '10px' }}>
                    {t('routines.editor.createAndAddBtn')}
                  </button>
                  <button type="button" onClick={() => setIsCreatingCustomEx(false)} className="btn-secondary" style={{ padding: '10px' }}>
                    {t('common.actions.cancel')}
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsCreatingCustomEx(true)}
                className="btn-ghost"
                style={{ alignSelf: 'flex-start', fontSize: '0.8rem', padding: '4px 8px' }}
              >
                <Plus size={14} />
                <span>{t('routines.editor.notFoundBtn')}</span>
              </button>
            )}

            {/* Lista Rolável do Catálogo */}
            <div style={{ overflowY: 'auto', flex: 1, paddingRight: '4px' }} className="clean-list">
              {filteredCatalog.map((ex) => {
                const alreadyInDay = currentDay.exercises.some(c => c.exerciseId === ex.id);
                return (
                  <div
                    key={ex.id}
                    className="clean-list-item"
                    style={{ padding: '12px 0' }}
                  >
                    <div
                      style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}
                      onClick={() => setInspectingExercise(ex)}
                    >
                      <strong style={{ fontSize: '0.92rem', color: 'var(--text-primary)', display: 'block' }}>
                        {getCatalogName(ex.id, ex.name)}
                      </strong>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        {getMuscleDescription(ex)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        handleAddExerciseToDay(ex);
                      }}
                      className={alreadyInDay ? 'btn-secondary' : 'btn-primary'}
                      style={{ width: 'auto', padding: '8px 14px', fontSize: '0.78rem', borderRadius: '999px' }}
                    >
                      {alreadyInDay ? t('routines.editor.addAnotherBadge') : t('common.actions.add')}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {inspectingExercise && (
        <ExerciseMuscleModal
          exercise={inspectingExercise}
          onClose={() => setInspectingExercise(null)}
          onSelect={(ex) => handleAddExerciseToDay(ex)}
        />
      )}

      <AgonConfirmModal
        modal={modalConfig}
        onClose={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
