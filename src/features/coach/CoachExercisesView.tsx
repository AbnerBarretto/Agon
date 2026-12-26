import React, { useMemo, useState } from 'react';
import { Check, ExternalLink, Plus, Search, StickyNote, Video, X } from 'lucide-react';
import type { ExerciseDefinition, MuscleGroup } from '../../types';
import { AgonStorageService } from '../../services/storage';
import type { CoachExerciseDefaults } from '../../services/coachEngine';

interface CoachExercisesViewProps {
  exerciseDefaults: Record<string, CoachExerciseDefaults>;
  onSaveExerciseDefault: (exerciseId: string, meta: CoachExerciseDefaults) => void;
}

const CATEGORIES: { id: string; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'peito', label: 'Peito' },
  { id: 'costas', label: 'Costas' },
  { id: 'ombros', label: 'Ombros' },
  { id: 'bracos', label: 'Braços' },
  { id: 'pernas', label: 'Pernas' },
  { id: 'core', label: 'Core' }
];

const CATEGORY_MUSCLES: Record<ExerciseDefinition['category'], MuscleGroup[]> = {
  peito: ['chest', 'triceps'],
  costas: ['lats', 'traps'],
  ombros: ['front_delts', 'side_delts'],
  bracos: ['biceps', 'triceps'],
  pernas: ['quads', 'hamstrings', 'glutes'],
  core: ['abs', 'obliques']
};

export const CoachExercisesView: React.FC<CoachExercisesViewProps> = ({
  exerciseDefaults,
  onSaveExerciseDefault
}) => {
  const [catalog, setCatalog] = useState<ExerciseDefinition[]>(() =>
    AgonStorageService.getAllExercises()
  );
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [editingExercise, setEditingExercise] = useState<ExerciseDefinition | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [videoInput, setVideoInput] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<ExerciseDefinition['category']>('peito');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((ex) => {
      if (category !== 'all' && ex.category !== category) return false;
      if (q && !ex.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [catalog, search, category]);

  const openEditMeta = (ex: ExerciseDefinition) => {
    const current = exerciseDefaults[ex.id];
    setEditingExercise(ex);
    setNoteInput(current?.defaultNote || '');
    setVideoInput(current?.videoUrl || '');
  };

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExercise) return;
    onSaveExerciseDefault(editingExercise.id, {
      defaultNote: noteInput.trim() || undefined,
      videoUrl: videoInput.trim() || undefined
    });
    setEditingExercise(null);
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created: ExerciseDefinition = {
      id: `custom_coach_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: newName.trim(),
      category: newCategory,
      primaryMuscles: CATEGORY_MUSCLES[newCategory],
      defaultSets: 3,
      defaultReps: 10,
      isCustom: true
    };
    AgonStorageService.addCustomExercise(created);
    setCatalog(AgonStorageService.getAllExercises());
    setNewName('');
    setIsCreating(false);
  };

  return (
    <div className="coach-page">
      <header className="coach-page-header">
        <div>
          <h1 className="coach-page-title">Biblioteca de Exercícios</h1>
          <p className="coach-page-subtitle tabular-nums">
            {catalog.length} exercícios • Configure notas técnicas padrão que preenchem automaticamente nas fichas.
          </p>
        </div>

        <button type="button" className="coach-btn-cobalt" onClick={() => setIsCreating((v) => !v)}>
          {isCreating ? <X size={16} /> : <Plus size={17} />}
          <span>{isCreating ? 'Cancelar' : 'Novo exercício'}</span>
        </button>
      </header>

      {isCreating && (
        <form className="coach-card coach-assessment-form" onSubmit={handleCreateCustom}>
          <div className="coach-editor-meta-grid">
            <div>
              <label htmlFor="coach-ex-name" className="coach-field-label">Nome do exercício</label>
              <input
                id="coach-ex-name"
                type="text"
                className="coach-input"
                placeholder="Ex: Remada Unilateral com Apoio no Banco"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div>
              <label htmlFor="coach-ex-cat" className="coach-field-label">Grupo muscular</label>
              <select
                id="coach-ex-cat"
                className="coach-input"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ExerciseDefinition['category'])}
              >
                {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" className="coach-btn-secondary" onClick={() => setIsCreating(false)}>Cancelar</button>
            <button type="submit" className="coach-btn-cobalt">
              <Check size={16} />
              <span>Adicionar ao catálogo</span>
            </button>
          </div>
        </form>
      )}

      <section className="coach-toolbar">
        <div className="coach-search-wrap">
          <Search size={16} className="coach-search-icon" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar exercício no catálogo..."
            className="coach-input coach-search-input"
            aria-label="Buscar exercício no catálogo"
          />
        </div>

        <div className="coach-filter-pills">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`coach-filter-pill ${category === cat.id ? 'active' : ''}`}
              onClick={() => setCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </section>

      <div className="coach-student-list">
        {filtered.slice(0, 60).map((ex) => {
          const meta = exerciseDefaults[ex.id];
          return (
            <div key={ex.id} className="coach-card coach-day-card-clean" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <strong className="coach-exercise-name">{ex.name}</strong>
                  <span className="coach-badge-muted" style={{ textTransform: 'capitalize' }}>
                    {ex.category}
                  </span>
                  {ex.isCustom && <span className="coach-badge-emerald">Personalizado</span>}
                </div>
                {meta?.defaultNote && <p className="coach-note-subtle">{meta.defaultNote}</p>}
                {meta?.videoUrl && (
                  <a
                    href={meta.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="coach-rail-link-btn"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '6px', textDecoration: 'none' }}
                  >
                    <Video size={13} />
                    <span>Ver vídeo de referência</span>
                    <ExternalLink size={11} />
                  </a>
                )}
              </div>

              <button
                type="button"
                className="coach-btn-secondary"
                style={{ minHeight: '36px', padding: '7px 12px', fontSize: '0.8rem' }}
                onClick={() => openEditMeta(ex)}
              >
                <StickyNote size={14} />
                <span>{meta?.defaultNote || meta?.videoUrl ? 'Editar nota padrão' : 'Nota padrão'}</span>
              </button>
            </div>
          );
        })}
      </div>

      {editingExercise && (
        <div
          className="coach-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Configurar nota padrão do exercício"
          onClick={() => setEditingExercise(null)}
        >
          <form
            className="coach-modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveMeta}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h2 className="coach-modal-title">{editingExercise.name}</h2>
                <p className="coach-modal-subtitle">
                  Esta nota será preenchida automaticamente sempre que você adicionar o exercício em uma ficha.
                </p>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setEditingExercise(null)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <label htmlFor="ex-default-note" className="coach-field-label">Nota técnica padrão</label>
              <input
                id="ex-default-note"
                type="text"
                className="coach-input"
                placeholder="Ex: Escápulas retraídas, descer em 3s controlados"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="ex-default-video" className="coach-field-label">Link de vídeo (YouTube / Instagram, opcional)</label>
              <input
                id="ex-default-video"
                type="url"
                className="coach-input"
                placeholder="https://youtube.com/watch?v=..."
                value={videoInput}
                onChange={(e) => setVideoInput(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="coach-btn-secondary" onClick={() => setEditingExercise(null)}>
                Cancelar
              </button>
              <button type="submit" className="coach-btn-cobalt">
                <Check size={16} />
                <span>Salvar padrão</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
