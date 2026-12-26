import React, { useState } from 'react';
import { Check, ClipboardList, Copy, Plus, Send, Trash2, X } from 'lucide-react';
import type { Routine } from '../../types';
import {
  formatExerciseDisplayName,
  type CoachRoutineTemplate,
  type CoachStudent
} from '../../services/coachEngine';
import { formatDateKey } from '../../services/dateUtils';

interface CoachTemplatesViewProps {
  templates: CoachRoutineTemplate[];
  students: CoachStudent[];
  coachName: string;
  onCreateTemplate: (template: CoachRoutineTemplate) => void;
  onDuplicateTemplate: (template: CoachRoutineTemplate) => void;
  onDeleteTemplate: (templateId: string) => void;
  onAssignTemplateToStudent: (studentId: string, routine: Routine) => void;
}

export const CoachTemplatesView: React.FC<CoachTemplatesViewProps> = ({
  templates,
  students,
  coachName,
  onCreateTemplate,
  onDuplicateTemplate,
  onDeleteTemplate,
  onAssignTemplateToStudent
}) => {
  const [assigningTemplate, setAssigningTemplate] = useState<CoachRoutineTemplate | null>(null);
  const [assignedFeedback, setAssignedFeedback] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Hipertrofia');
  const [newDesc, setNewDesc] = useState('');

  const handleAssign = (student: CoachStudent) => {
    if (!assigningTemplate) return;
    const clonedRoutine: Routine = {
      id: `coach_routine_${student.id}_${Date.now()}`,
      name: assigningTemplate.name,
      description: assigningTemplate.description,
      days: JSON.parse(JSON.stringify(assigningTemplate.days)),
      isActive: true,
      isReadOnlyStructure: true,
      assignedByCoachId: 'coach_local',
      assignedByCoachName: coachName,
      createdAt: new Date().toISOString()
    };
    onAssignTemplateToStudent(student.id, clonedRoutine);
    setAssigningTemplate(null);
    setAssignedFeedback(`Modelo "${assigningTemplate.name}" atribuído para ${student.name}.`);
    setTimeout(() => setAssignedFeedback(null), 3200);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const tpl: CoachRoutineTemplate = {
      id: `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: newName.trim(),
      category: newCategory.trim() || 'Geral',
      description: newDesc.trim() || undefined,
      createdAt: formatDateKey(new Date()),
      days: [
        {
          id: `tpl_day_${Date.now()}_1`,
          name: 'Treino A',
          exercises: [
            { exerciseId: 'supino-reto-barra', targetSets: 4, targetReps: 10, repRange: '8-12', restSeconds: 90 }
          ],
          cardios: []
        }
      ]
    };
    onCreateTemplate(tpl);
    setNewName('');
    setNewDesc('');
    setIsCreating(false);
  };

  return (
    <div className="coach-page">
      <header className="coach-page-header">
        <div>
          <h1 className="coach-page-title">Modelos de Fichas</h1>
          <p className="coach-page-subtitle">
            Biblioteca reutilizável para atribuir fichas completas a qualquer aluno em 1 clique.
          </p>
        </div>

        <button type="button" className="coach-btn-cobalt" onClick={() => setIsCreating((v) => !v)}>
          {isCreating ? <X size={16} /> : <Plus size={17} />}
          <span>{isCreating ? 'Cancelar' : 'Novo modelo'}</span>
        </button>
      </header>

      {assignedFeedback && (
        <div className="coach-toast-banner" role="status">
          <Check size={16} />
          <span>{assignedFeedback}</span>
        </div>
      )}

      {isCreating && (
        <form className="coach-card coach-assessment-form" onSubmit={handleCreateSubmit}>
          <div className="coach-editor-meta-grid">
            <div>
              <label htmlFor="tpl-name" className="coach-field-label">Nome do modelo</label>
              <input
                id="tpl-name"
                type="text"
                className="coach-input"
                placeholder="Ex: ABCD Hipertrofia Avançado"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div>
              <label htmlFor="tpl-category" className="coach-field-label">Categoria</label>
              <input
                id="tpl-category"
                type="text"
                className="coach-input"
                placeholder="Ex: Hipertrofia, Emagrecimento, Força"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor="tpl-desc" className="coach-field-label">Descrição (opcional)</label>
            <input
              id="tpl-desc"
              type="text"
              className="coach-input"
              placeholder="Ex: Foco em progressão linear e volume moderado"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" className="coach-btn-secondary" onClick={() => setIsCreating(false)}>
              Cancelar
            </button>
            <button type="submit" className="coach-btn-cobalt">
              <Check size={16} />
              <span>Criar modelo</span>
            </button>
          </div>
        </form>
      )}

      {templates.length === 0 ? (
        <div className="coach-empty-state">
          <div className="coach-empty-icon" aria-hidden="true">
            <ClipboardList size={24} />
          </div>
          <h3>Nenhum modelo salvo</h3>
          <p>Crie seu primeiro modelo de ficha para acelerar a prescrição dos seus alunos.</p>
        </div>
      ) : (
        <div className="coach-days-grid">
          {templates.map((tpl) => {
            const totalEx = tpl.days.reduce((acc, d) => acc + d.exercises.length, 0);
            return (
              <article key={tpl.id} className="coach-card coach-day-card-clean" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                    <div>
                      <h2 className="coach-day-title">{tpl.name}</h2>
                      <span className="coach-muted-copy tabular-nums">
                        {tpl.category || 'Geral'} • {tpl.days.length}{' '}
                        {tpl.days.length === 1 ? 'dia' : 'dias'} • {totalEx} exercícios
                      </span>
                    </div>
                  </div>
                  {tpl.description && (
                    <p className="coach-muted-copy" style={{ marginTop: '8px', lineHeight: 1.45 }}>
                      {tpl.description}
                    </p>
                  )}

                  <div className="coach-exercise-preview-list coach-exercise-preview-list--dense">
                    {tpl.days.map((d, idx) => (
                      <div key={d.id} className="coach-exercise-preview-row coach-exercise-preview-row--hairline">
                        <div className="coach-exercise-preview-main">
                          <span className="coach-exercise-name">
                            <span className="coach-day-mono-index" style={{ marginRight: '8px' }}>
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            {d.name}
                          </span>
                          <span className="coach-exercise-prescription tabular-nums">
                            {d.exercises.map((e) => formatExerciseDisplayName(e.exerciseId)).slice(0, 2).join(', ')}
                            {d.exercises.length > 2 ? ` +${d.exercises.length - 2}` : ''}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '10px', borderTop: '1px solid var(--coach-border)' }}>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => onDuplicateTemplate(tpl)}
                      style={{ fontSize: '0.8rem', padding: '6px 10px' }}
                    >
                      <Copy size={14} />
                      <span>Duplicar</span>
                    </button>
                    <button
                      type="button"
                      className="coach-icon-danger-btn"
                      style={{ width: '34px', height: '34px' }}
                      onClick={() => onDeleteTemplate(tpl.id)}
                      aria-label={`Excluir modelo ${tpl.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="coach-btn-cobalt"
                    style={{ minHeight: '36px', padding: '7px 14px', fontSize: '0.82rem' }}
                    onClick={() => setAssigningTemplate(tpl)}
                  >
                    <Send size={14} />
                    <span>Atribuir ao aluno</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal para escolher qual aluno receberá o modelo */}
      {assigningTemplate && (
        <div
          className="coach-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Atribuir modelo ao aluno"
          onClick={() => setAssigningTemplate(null)}
        >
          <div className="coach-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 className="coach-modal-title">Atribuir modelo</h2>
                <p className="coach-modal-subtitle">
                  Escolha o aluno que receberá <strong>{assigningTemplate.name}</strong>.
                </p>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setAssigningTemplate(null)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="coach-catalog-list">
              {students.map((student) => (
                <button
                  key={student.id}
                  type="button"
                  className="coach-catalog-item"
                  onClick={() => handleAssign(student)}
                >
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.9rem' }}>{student.name}</strong>
                    <span className="coach-muted-copy" style={{ fontSize: '0.76rem' }}>
                      {student.activeRoutine ? `Atual: ${student.activeRoutine.name}` : 'Sem ficha'}
                    </span>
                  </div>
                  <Send size={15} style={{ color: 'var(--coach-cobalt)' }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
