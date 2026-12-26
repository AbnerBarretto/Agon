import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Lock,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X
} from 'lucide-react';
import type { ExerciseDefinition, Routine, RoutineDay, RoutineExerciseConfig } from '../../types';
import { AgonStorageService } from '../../services/storage';
import type { CoachExerciseDefaults, CoachStudent } from '../../services/coachEngine';

interface CoachRoutineEditorProps {
  student: CoachStudent;
  coachName: string;
  exerciseDefaults?: Record<string, CoachExerciseDefaults>;
  onSave: (routine: Routine) => void;
  onCancel: () => void;
}

export const CoachRoutineEditor: React.FC<CoachRoutineEditorProps> = ({
  student,
  coachName,
  exerciseDefaults = {},
  onSave,
  onCancel
}) => {
  const initialRoutine = student.activeRoutine;
  const allExercises = useMemo(() => AgonStorageService.getAllExercises(), []);

  const [routineName, setRoutineName] = useState(
    initialRoutine?.name || `Ficha de ${student.name.split(' ')[0]}`
  );
  const [routineDescription, setRoutineDescription] = useState(
    initialRoutine?.description || ''
  );
  const [days, setDays] = useState<RoutineDay[]>(() => {
    if (initialRoutine && initialRoutine.days.length > 0) {
      return JSON.parse(JSON.stringify(initialRoutine.days)) as RoutineDay[];
    }
    return [
      {
        id: `coach_day_${Date.now()}_1`,
        name: 'Treino A - Push',
        exercises: [
          {
            exerciseId: 'supino-reto-barra',
            targetSets: 4,
            targetReps: 10,
            repRange: '8-12',
            restSeconds: 90,
            coachNote: ''
          }
        ],
        cardios: []
      }
    ];
  });

  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');

  const safeDayIdx = Math.min(activeDayIdx, Math.max(0, days.length - 1));
  const currentDay = days[safeDayIdx];

  const getExerciseDef = (id: string): ExerciseDefinition | undefined =>
    allExercises.find((e) => e.id === id);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return allExercises.slice(0, 40);
    return allExercises.filter((ex) => ex.name.toLowerCase().includes(q)).slice(0, 40);
  }, [allExercises, catalogSearch]);

  const handleAddDay = () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const nextLetter = letters[days.length] || String(days.length + 1);
    const newDay: RoutineDay = {
      id: `coach_day_${Date.now()}_${days.length + 1}`,
      name: `Treino ${nextLetter}`,
      exercises: [],
      cardios: []
    };
    setDays((prev) => [...prev, newDay]);
    setActiveDayIdx(days.length);
  };

  const handleRemoveDay = (idx: number) => {
    if (days.length <= 1) return;
    setDays((prev) => prev.filter((_, i) => i !== idx));
    setActiveDayIdx(Math.max(0, idx - 1));
  };

  const handleUpdateDayName = (name: string) => {
    setDays((prev) => prev.map((d, i) => (i === safeDayIdx ? { ...d, name } : d)));
  };

  const handleAddExercise = (exDef: ExerciseDefinition) => {
    const defaultNote = exerciseDefaults[exDef.id]?.defaultNote || '';
    const newConfig: RoutineExerciseConfig = {
      exerciseId: exDef.id,
      targetSets: exDef.defaultSets || 3,
      targetReps: exDef.defaultReps || 10,
      repRange: `${exDef.defaultReps || 10}`,
      restSeconds: 90,
      coachNote: defaultNote
    };
    setDays((prev) =>
      prev.map((d, i) =>
        i === safeDayIdx ? { ...d, exercises: [...d.exercises, newConfig] } : d
      )
    );
    setIsCatalogOpen(false);
    setCatalogSearch('');
  };

  const handleUpdateExercise = (
    exIdx: number,
    patch: Partial<RoutineExerciseConfig>
  ) => {
    setDays((prev) =>
      prev.map((d, i) => {
        if (i !== safeDayIdx) return d;
        const updatedExercises = d.exercises.map((ex, j) =>
          j === exIdx ? { ...ex, ...patch } : ex
        );
        return { ...d, exercises: updatedExercises };
      })
    );
  };

  const handleMoveExercise = (exIdx: number, dir: -1 | 1) => {
    const targetIdx = exIdx + dir;
    if (!currentDay || targetIdx < 0 || targetIdx >= currentDay.exercises.length) return;
    setDays((prev) =>
      prev.map((d, i) => {
        if (i !== safeDayIdx) return d;
        const copy = [...d.exercises];
        const [moved] = copy.splice(exIdx, 1);
        copy.splice(targetIdx, 0, moved);
        return { ...d, exercises: copy };
      })
    );
  };

  const handleRemoveExercise = (exIdx: number) => {
    setDays((prev) =>
      prev.map((d, i) =>
        i === safeDayIdx
          ? { ...d, exercises: d.exercises.filter((_, j) => j !== exIdx) }
          : d
      )
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedDays = days.map((d, idx) => ({
      ...d,
      name: d.name.trim() || `Treino ${idx + 1}`,
      exercises: d.exercises.map((ex) => {
        const parsedReps = parseInt(ex.repRange || String(ex.targetReps), 10);
        return {
          ...ex,
          targetSets: Math.max(1, ex.targetSets || 3),
          targetReps: Number.isFinite(parsedReps) && parsedReps > 0 ? parsedReps : ex.targetReps || 10,
          repRange: ex.repRange?.trim() || undefined,
          restSeconds: Math.max(0, ex.restSeconds ?? 90),
          coachNote: ex.coachNote?.trim() || undefined
        };
      })
    }));

    const routine: Routine = {
      id: initialRoutine?.id || `coach_routine_${student.id}_${Date.now()}`,
      name: routineName.trim() || `Ficha de ${student.name}`,
      description: routineDescription.trim() || undefined,
      days: cleanedDays,
      isActive: true,
      isReadOnlyStructure: true,
      assignedByCoachId: initialRoutine?.assignedByCoachId || 'coach_local',
      assignedByCoachName: coachName,
      createdAt: initialRoutine?.createdAt || new Date().toISOString()
    };

    onSave(routine);
  };

  return (
    <form className="coach-page" onSubmit={handleSubmit}>
      {/* Barra superior do editor */}
      <header className="coach-page-header">
        <div>
          <button
            type="button"
            className="btn-ghost"
            onClick={onCancel}
            style={{ padding: '6px 10px', marginLeft: '-10px', marginBottom: '6px', fontSize: '0.84rem' }}
          >
            <ArrowLeft size={16} />
            <span>Voltar para {student.name}</span>
          </button>
          <h1 className="coach-page-title">
            {initialRoutine ? 'Editar ficha do aluno' : 'Criar ficha do aluno'}
          </h1>
          <p className="coach-page-subtitle">
            <Lock size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '5px' }} />
            A estrutura fica em modo somente leitura para {student.name} (o aluno registra cargas e séries).
          </p>
        </div>

        <button type="submit" className="coach-btn-cobalt">
          <Check size={17} strokeWidth={2.5} />
          <span>Salvar e publicar ficha</span>
        </button>
      </header>

      {/* Metadados da Ficha */}
      <section className="coach-card coach-editor-meta-grid">
        <div>
          <label htmlFor="coach-routine-name" className="coach-field-label">
            Nome da ficha
          </label>
          <input
            id="coach-routine-name"
            type="text"
            value={routineName}
            onChange={(e) => setRoutineName(e.target.value)}
            placeholder="Ex: Hipertrofia Push / Pull / Legs"
            className="coach-input"
            required
          />
        </div>

        <div>
          <label htmlFor="coach-routine-desc" className="coach-field-label">
            Objetivo ou orientação geral (opcional)
          </label>
          <input
            id="coach-routine-desc"
            type="text"
            value={routineDescription}
            onChange={(e) => setRoutineDescription(e.target.value)}
            placeholder="Ex: Progressão semanal com 1-2 RIR"
            className="coach-input"
          />
        </div>
      </section>

      {/* Seletor de Dias */}
      <section className="coach-editor-days-bar">
        <div className="coach-filter-pills">
          {days.map((day, idx) => (
            <button
              key={day.id}
              type="button"
              onClick={() => setActiveDayIdx(idx)}
              className={`coach-filter-pill ${idx === safeDayIdx ? 'active' : ''}`}
            >
              {day.name || `Dia ${idx + 1}`} ({day.exercises.length})
            </button>
          ))}
        </div>

        <button type="button" className="coach-btn-secondary" onClick={handleAddDay}>
          <Plus size={16} />
          <span>Adicionar dia</span>
        </button>
      </section>

      {/* Editor do Dia Atual */}
      {currentDay && (
        <section className="coach-card coach-editor-day-panel">
          <div className="coach-editor-day-header">
            <div style={{ flex: 1 }}>
              <label htmlFor="coach-day-name" className="coach-field-label">
                Nome do dia {safeDayIdx + 1}
              </label>
              <input
                id="coach-day-name"
                type="text"
                value={currentDay.name}
                onChange={(e) => handleUpdateDayName(e.target.value)}
                placeholder="Ex: Treino A - Push"
                className="coach-input"
              />
            </div>

            {days.length > 1 && (
              <button
                type="button"
                className="coach-btn-danger-ghost"
                onClick={() => handleRemoveDay(safeDayIdx)}
              >
                <Trash2 size={15} />
                <span>Remover dia</span>
              </button>
            )}
          </div>

          <div className="coach-editor-exercises">
            {currentDay.exercises.length === 0 ? (
              <div className="coach-empty-inline">
                <p>Nenhum exercício neste dia ainda.</p>
              </div>
            ) : (
              currentDay.exercises.map((ex, exIdx) => {
                const def = getExerciseDef(ex.exerciseId);
                return (
                  <div key={`${ex.exerciseId}-${exIdx}`} className="coach-editor-exercise-row">
                    <div className="coach-editor-exercise-top">
                      <strong className="coach-exercise-name">
                        {ex.customName || def?.name || ex.exerciseId}
                      </strong>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => handleMoveExercise(exIdx, -1)}
                          disabled={exIdx === 0}
                          aria-label="Mover exercício para cima"
                        >
                          <ChevronUp size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => handleMoveExercise(exIdx, 1)}
                          disabled={exIdx === currentDay.exercises.length - 1}
                          aria-label="Mover exercício para baixo"
                        >
                          <ChevronDown size={16} />
                        </button>
                        <button
                          type="button"
                          className="coach-icon-danger-btn"
                          onClick={() => handleRemoveExercise(exIdx)}
                          aria-label="Remover exercício"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="coach-editor-inputs-grid">
                      <div>
                        <label className="coach-field-label">Séries</label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={ex.targetSets}
                          onChange={(e) =>
                            handleUpdateExercise(exIdx, {
                              targetSets: Math.max(1, parseInt(e.target.value, 10) || 1)
                            })
                          }
                          className="coach-input tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="coach-field-label">Faixa de reps</label>
                        <input
                          type="text"
                          value={ex.repRange ?? String(ex.targetReps)}
                          onChange={(e) =>
                            handleUpdateExercise(exIdx, {
                              repRange: e.target.value
                            })
                          }
                          placeholder="8-12"
                          className="coach-input tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="coach-field-label">Descanso (s)</label>
                        <input
                          type="number"
                          min={0}
                          max={600}
                          step={15}
                          value={ex.restSeconds ?? 90}
                          onChange={(e) =>
                            handleUpdateExercise(exIdx, {
                              restSeconds: Math.max(0, parseInt(e.target.value, 10) || 0)
                            })
                          }
                          className="coach-input tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="coach-note-input-wrap">
                      <label className="coach-field-label" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <StickyNote size={13} />
                        <span>Nota do Personal (opcional)</span>
                      </label>
                      <input
                        type="text"
                        value={ex.coachNote || ''}
                        onChange={(e) =>
                          handleUpdateExercise(exIdx, { coachNote: e.target.value })
                        }
                        placeholder="Ex: Controlar a descida em 3s e pausar no fundo"
                        className="coach-input"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <button
            type="button"
            className="coach-btn-secondary"
            onClick={() => setIsCatalogOpen(true)}
            style={{ width: '100%', justifyContent: 'center', marginTop: '14px' }}
          >
            <Plus size={16} />
            <span>Adicionar exercício</span>
          </button>
        </section>
      )}

      {/* Modal de Catálogo de Exercícios */}
      {isCatalogOpen && (
        <div
          className="coach-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Selecionar exercício"
          onClick={() => setIsCatalogOpen(false)}
        >
          <div className="coach-modal-card coach-catalog-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="coach-modal-title">Adicionar exercício</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setIsCatalogOpen(false)}
                aria-label="Fechar catálogo"
              >
                <X size={18} />
              </button>
            </div>

            <div className="coach-search-wrap">
              <Search size={16} className="coach-search-icon" aria-hidden="true" />
              <input
                type="search"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Buscar exercício..."
                className="coach-input coach-search-input"
                autoFocus
              />
            </div>

            <div className="coach-catalog-list">
              {filteredCatalog.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  className="coach-catalog-item"
                  onClick={() => handleAddExercise(ex)}
                >
                  <span>{ex.name}</span>
                  <Plus size={16} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
