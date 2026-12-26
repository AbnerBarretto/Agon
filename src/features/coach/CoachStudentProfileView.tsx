import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Edit3,
  Flame,
  Lock,
  MessageCircle,
  Plus,
  StickyNote,
  Trash2
} from 'lucide-react';
import {
  buildStudentWhatsAppUrl,
  formatLastWorkoutLabel,
  getDaysSinceDate,
  getStudentInitials,
  getStudentStatus,
  type CoachStudent
} from '../../services/coachEngine';
import { AgonStorageService } from '../../services/storage';
import { formatDateKey } from '../../services/dateUtils';
import { formatVolumeDisplay } from '../../utils/volumeFormat';
import { AgonConfirmModal, type AgonModalState } from '../../components/AgonConfirmModal';

interface CoachStudentProfileViewProps {
  student: CoachStudent;
  onBack: () => void;
  onEditRoutine: () => void;
  onRemoveStudent: (studentId: string) => void;
}

function formatDurationMinutes(durationSeconds: number): string {
  const mins = Math.max(1, Math.round(durationSeconds / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${h}h ${rem}min` : `${h}h`;
}

function formatDatePtBr(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export const CoachStudentProfileView: React.FC<CoachStudentProfileViewProps> = ({
  student,
  onBack,
  onEditRoutine,
  onRemoveStudent
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'routine' | 'history'>('routine');
  const [expandedSessions, setExpandedSessions] = useState<Record<string, boolean>>({});
  const [confirmModal, setConfirmModal] = useState<AgonModalState>({
    isOpen: false,
    title: '',
    message: ''
  });

  const allExercises = AgonStorageService.getAllExercises();
  const todayIso = formatDateKey(new Date());
  const daysSince = getDaysSinceDate(student.lastWorkoutDate, todayIso);
  const status = getStudentStatus(student, todayIso);
  const whatsappUrl = buildStudentWhatsAppUrl(student.phone, student.name);

  const getExerciseName = (exerciseId: string, customName?: string): string => {
    if (customName?.trim()) return customName.trim();
    return allExercises.find((e) => e.id === exerciseId)?.name || exerciseId;
  };

  const toggleSession = (sessionId: string) => {
    setExpandedSessions((prev) => ({ ...prev, [sessionId]: !prev[sessionId] }));
  };

  const handleRequestRemove = () => {
    setConfirmModal({
      isOpen: true,
      type: 'danger',
      title: 'Desvincular aluno',
      message: `Tem certeza que deseja desvincular ${student.name} do seu painel? O histórico local deste aluno no modo personal será removido.`,
      confirmText: 'Desvincular',
      cancelText: 'Cancelar',
      onConfirm: () => onRemoveStudent(student.id)
    });
  };

  return (
    <div className="coach-page">
      {/* Header do Aluno */}
      <div className="coach-profile-top">
        <button
          type="button"
          className="btn-ghost"
          onClick={onBack}
          style={{ padding: '6px 10px', marginLeft: '-10px', fontSize: '0.86rem' }}
        >
          <ArrowLeft size={16} />
          <span>Meus Alunos</span>
        </button>

        <div className="coach-profile-header-card">
          <div className="coach-profile-identity">
            <div className="coach-avatar coach-avatar--lg" aria-hidden="true">
              {getStudentInitials(student.name)}
            </div>
            <div>
              <h1 className="coach-profile-name">{student.name}</h1>
              <div className="coach-profile-meta tabular-nums">
                <span className="coach-streak-pill">
                  <Flame
                    size={14}
                    style={{
                      color: student.currentStreakDays > 0 ? '#F59E0B' : 'var(--text-muted)'
                    }}
                  />
                  <span>
                    {student.currentStreakDays}{' '}
                    {student.currentStreakDays === 1 ? 'dia de streak' : 'dias de streak'}
                  </span>
                </span>
                <span
                  className={`coach-status-dot-label ${
                    status === 'trained_today'
                      ? 'status-emerald'
                      : status === 'inactive_3d'
                        ? 'status-amber'
                        : 'status-muted'
                  }`}
                >
                  • Último treino: {formatLastWorkoutLabel(daysSince)}
                </span>
              </div>
            </div>
          </div>

          <div className="coach-profile-actions">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="coach-btn-secondary"
              title={`Abrir WhatsApp de ${student.name}`}
              aria-label={`Conversar no WhatsApp com ${student.name}`}
              style={{ textDecoration: 'none' }}
            >
              <MessageCircle size={17} />
              <span>WhatsApp</span>
            </a>

            <button
              type="button"
              className="coach-icon-danger-btn"
              onClick={handleRequestRemove}
              title="Desvincular aluno"
              aria-label={`Desvincular ${student.name}`}
            >
              <Trash2 size={17} />
            </button>
          </div>
        </div>
      </div>

      {/* Sub-abas Segmentadas */}
      <div className="coach-segmented-bar" role="tablist" aria-label="Seções do aluno">
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'routine'}
          className={`coach-segmented-btn ${activeSubTab === 'routine' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('routine')}
        >
          Ficha Ativa
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'history'}
          className={`coach-segmented-btn ${activeSubTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('history')}
        >
          Histórico ({student.recentSessions.length})
        </button>
      </div>

      {/* Conteúdo: Ficha Ativa */}
      {activeSubTab === 'routine' && (
        <section className="coach-section-stack">
          {!student.activeRoutine ? (
            <div className="coach-empty-state">
              <div className="coach-empty-icon" aria-hidden="true">
                <Dumbbell size={24} />
              </div>
              <h3>Nenhuma ficha ativa</h3>
              <p>
                Crie uma ficha personalizada com séries, repetições, descanso e notas técnicas para{' '}
                {student.name}.
              </p>
              <button type="button" className="coach-btn-cobalt" onClick={onEditRoutine}>
                <Plus size={17} />
                <span>Criar ficha</span>
              </button>
            </div>
          ) : (
            <>
              <div className="coach-routine-summary-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h2 className="coach-section-title">{student.activeRoutine.name}</h2>
                    <span className="badge-indigo">Ativa</span>
                    <span className="coach-readonly-pill">
                      <Lock size={12} />
                      <span>Estrutura protegida</span>
                    </span>
                  </div>
                  {student.activeRoutine.description && (
                    <p className="coach-muted-copy" style={{ marginTop: '4px' }}>
                      {student.activeRoutine.description}
                    </p>
                  )}
                </div>

                <button type="button" className="coach-btn-cobalt" onClick={onEditRoutine}>
                  <Edit3 size={16} />
                  <span>Editar ficha</span>
                </button>
              </div>

              <div className="coach-days-grid">
                {student.activeRoutine.days.map((day, idx) => (
                  <article key={day.id} className="coach-card">
                    <div className="coach-day-card-header">
                      <span className="coach-day-index tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <h3 className="coach-day-title">{day.name}</h3>
                        <span className="coach-muted-copy tabular-nums">
                          {day.exercises.length}{' '}
                          {day.exercises.length === 1 ? 'exercício' : 'exercícios'}
                        </span>
                      </div>
                    </div>

                    <div className="coach-exercise-preview-list">
                      {day.exercises.map((ex, exIdx) => (
                        <div key={`${ex.exerciseId}-${exIdx}`} className="coach-exercise-preview-row">
                          <div className="coach-exercise-preview-main">
                            <span className="coach-exercise-name">
                              {getExerciseName(ex.exerciseId, ex.customName)}
                            </span>
                            <span className="coach-exercise-prescription tabular-nums">
                              {ex.targetSets} × {ex.repRange || ex.targetReps} reps •{' '}
                              {ex.restSeconds ?? 60}s
                            </span>
                          </div>
                          {ex.coachNote && (
                            <div className="coach-note-callout">
                              <StickyNote size={13} style={{ flexShrink: 0, marginTop: '2px' }} />
                              <span>{ex.coachNote}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* Conteúdo: Histórico */}
      {activeSubTab === 'history' && (
        <section className="coach-section-stack">
          {student.recentSessions.length === 0 ? (
            <div className="coach-empty-state">
              <div className="coach-empty-icon" aria-hidden="true">
                <Calendar size={24} />
              </div>
              <h3>Nenhum treino concluído ainda</h3>
              <p>
                Assim que {student.name} finalizar treinos no Agon, o histórico com cargas e séries
                aparecerá aqui.
              </p>
            </div>
          ) : (
            <div className="coach-history-list">
              {student.recentSessions.map((session) => {
                const isExpanded = !!expandedSessions[session.id];
                return (
                  <article key={session.id} className="coach-card coach-history-card">
                    <button
                      type="button"
                      className="coach-history-header-btn"
                      onClick={() => toggleSession(session.id)}
                      aria-expanded={isExpanded}
                    >
                      <div style={{ textAlign: 'left', minWidth: 0 }}>
                        <div className="coach-history-title-row">
                          <strong className="coach-day-title">{session.dayName}</strong>
                          <span className="coach-badge-emerald">Concluído</span>
                        </div>
                        <div className="coach-history-meta tabular-nums">
                          <span>
                            <Calendar size={13} /> {formatDatePtBr(session.date)}
                          </span>
                          <span>
                            <Clock size={13} /> {formatDurationMinutes(session.durationSeconds)}
                          </span>
                          <span>
                            {session.exercises.length}{' '}
                            {session.exercises.length === 1 ? 'exercício' : 'exercícios'}
                          </span>
                          <span>
                            {formatVolumeDisplay(session.totalVolumeKg, (n) =>
                              n.toLocaleString('pt-BR')
                            )}
                          </span>
                        </div>
                      </div>
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>

                    {isExpanded && (
                      <div className="coach-history-details">
                        {session.exercises.map((ex, idx) => (
                          <div key={`${ex.exerciseId}-${idx}`} className="coach-history-exercise">
                            <strong className="coach-exercise-name">{ex.exerciseName}</strong>
                            <div className="coach-history-sets tabular-nums">
                              {ex.sets.map((s) => (
                                <span
                                  key={s.setNumber}
                                  className={`coach-set-chip ${s.completed ? 'completed' : ''}`}
                                >
                                  S{s.setNumber}: {s.weightKg}kg × {s.reps}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      <AgonConfirmModal
        modal={confirmModal}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
