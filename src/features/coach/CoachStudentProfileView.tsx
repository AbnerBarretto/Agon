import React, { useMemo, useState } from 'react';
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
  Trash2,
  TrendingUp
} from 'lucide-react';
import {
  buildStudentWhatsAppUrl,
  computeStudentExerciseProgression,
  formatExerciseDisplayName,
  formatLastWorkoutLabel,
  getDaysSinceDate,
  getStudentInitials,
  getStudentStatus,
  type CoachStudent
} from '../../services/coachEngine';
import type { PhysicalAssessment } from '../../services/assessmentEngine';
import { AgonStorageService } from '../../services/storage';
import { formatDateKey } from '../../services/dateUtils';
import { formatVolumeDisplay } from '../../utils/volumeFormat';
import { AgonConfirmModal, type AgonModalState } from '../../components/AgonConfirmModal';
import { CoachAssessmentTab } from './CoachAssessmentTab';

interface CoachStudentProfileViewProps {
  student: CoachStudent;
  onBack: () => void;
  onEditRoutine: () => void;
  onRemoveStudent: (studentId: string) => void;
  onAddAssessment: (studentId: string, assessment: PhysicalAssessment) => void;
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
  onRemoveStudent,
  onAddAssessment
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'routine' | 'history' | 'assessment'>('routine');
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
  const totalRoutineExercises = student.activeRoutine
    ? student.activeRoutine.days.reduce((sum, d) => sum + d.exercises.length, 0)
    : 0;
  const totalRecentVolumeKg = student.recentSessions.reduce(
    (sum, s) => sum + s.totalVolumeKg,
    0
  );
  const latestSession = student.recentSessions[0] || null;
  const exerciseProgression = useMemo(
    () => computeStudentExerciseProgression(student.recentSessions),
    [student.recentSessions]
  );
  const assessments = student.assessments || [];

  const getExerciseName = (exerciseId: string, customName?: string): string => {
    if (customName?.trim()) return formatExerciseDisplayName(customName.trim());
    const catalogName = allExercises.find((e) => e.id === exerciseId)?.name;
    return formatExerciseDisplayName(catalogName || exerciseId);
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
    <div className="coach-page coach-profile-page">
      {/* 1. Header do Aluno direto no fundo da página (sem card ao redor) */}
      <div className="coach-profile-top">
        <button
          type="button"
          className="btn-ghost"
          onClick={onBack}
          style={{ padding: '4px 8px', marginLeft: '-8px', fontSize: '0.84rem' }}
        >
          <ArrowLeft size={15} />
          <span>Meus Alunos</span>
        </button>

        <div className="coach-profile-header-plain">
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
              <MessageCircle size={16} />
              <span>WhatsApp</span>
            </a>

            <button
              type="button"
              className="coach-icon-danger-btn"
              onClick={handleRequestRemove}
              title="Desvincular aluno"
              aria-label={`Desvincular ${student.name}`}
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Abas limpas estilo underline (Linear + Hevy Coach) */}
      <div className="coach-underline-tabs" role="tablist" aria-label="Seções do aluno">
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'routine'}
          className={`coach-underline-tab ${activeSubTab === 'routine' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('routine')}
        >
          Ficha Ativa
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'history'}
          className={`coach-underline-tab ${activeSubTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('history')}
        >
          Histórico ({student.recentSessions.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'assessment'}
          className={`coach-underline-tab ${activeSubTab === 'assessment' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('assessment')}
        >
          Avaliação ({assessments.length})
        </button>
      </div>

      {/* Conteúdo: Ficha Ativa em layout desktop amplo (2 colunas: Fichas + Painel lateral de Resumo) */}
      {activeSubTab === 'routine' && (
        <div className="coach-profile-split">
          <section className="coach-section-stack" style={{ minWidth: 0 }}>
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
                {/* 3. Título da ficha sem badges coloridas: apenas ponto verde + cadeado discreto */}
                <div className="coach-routine-summary-header">
                  <div>
                    <div className="coach-routine-title-line">
                      <h2 className="coach-section-title coach-section-title--tight">
                        {student.activeRoutine.name}
                      </h2>
                      <span className="coach-inline-active-status">
                        <span className="coach-inline-dot" aria-hidden="true" />
                        <span>Ativa</span>
                      </span>
                      <span
                        className="coach-inline-lock"
                        title="Estrutura protegida (somente leitura para o aluno)"
                        aria-label="Estrutura protegida"
                      >
                        <Lock size={13} />
                      </span>
                    </div>
                    {student.activeRoutine.description && (
                      <p className="coach-muted-copy" style={{ marginTop: '4px' }}>
                        {student.activeRoutine.description}
                      </p>
                    )}
                  </div>

                  <button type="button" className="coach-btn-cobalt" onClick={onEditRoutine}>
                    <Edit3 size={15} />
                    <span>Editar ficha</span>
                  </button>
                </div>

                {/* 6. Cards dos treinos com índice tipográfico mono e divisórias sutis */}
                <div className="coach-days-grid">
                  {student.activeRoutine.days.map((day, idx) => (
                    <article key={day.id} className="coach-card coach-day-card-clean">
                      <div className="coach-day-card-header">
                        <span className="coach-day-mono-index tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <h3 className="coach-day-title">{day.name}</h3>
                          <span className="coach-muted-copy tabular-nums">
                            {day.exercises.length}{' '}
                            {day.exercises.length === 1 ? 'exercício' : 'exercícios'}
                          </span>
                        </div>
                      </div>

                      <div className="coach-exercise-preview-list coach-exercise-preview-list--dense">
                        {day.exercises.map((ex, exIdx) => (
                          <div
                            key={`${ex.exerciseId}-${exIdx}`}
                            className="coach-exercise-preview-row coach-exercise-preview-row--hairline"
                          >
                            <div className="coach-exercise-preview-main">
                              <span className="coach-exercise-name">
                                {getExerciseName(ex.exerciseId, ex.customName)}
                              </span>
                              <span className="coach-exercise-prescription tabular-nums">
                                {ex.targetSets} × {ex.repRange || ex.targetReps} •{' '}
                                {ex.restSeconds ?? 60}s
                              </span>
                            </div>
                            {ex.coachNote && (
                              <p className="coach-note-subtle">{ex.coachNote}</p>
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

          {/* Coluna lateral direita: resumo denso do aluno */}
          <aside className="coach-profile-rail" aria-label="Resumo do aluno">
            <div className="coach-card coach-rail-card">
              <span className="coach-rail-title">Resumo do aluno</span>
              <div className="coach-rail-stats-grid tabular-nums">
                <div className="coach-rail-stat">
                  <span className="coach-rail-stat-label">Dias na ficha</span>
                  <strong className="coach-rail-stat-value">
                    {student.activeRoutine ? student.activeRoutine.days.length : 0}
                  </strong>
                </div>
                <div className="coach-rail-stat">
                  <span className="coach-rail-stat-label">Exercícios</span>
                  <strong className="coach-rail-stat-value">{totalRoutineExercises}</strong>
                </div>
                <div className="coach-rail-stat">
                  <span className="coach-rail-stat-label">Treinos recentes</span>
                  <strong className="coach-rail-stat-value">{student.recentSessions.length}</strong>
                </div>
                <div className="coach-rail-stat">
                  <span className="coach-rail-stat-label">Volume recente</span>
                  <strong className="coach-rail-stat-value">
                    {formatVolumeDisplay(totalRecentVolumeKg, (n) => n.toLocaleString('pt-BR'))}
                  </strong>
                </div>
              </div>
            </div>

            <div className="coach-card coach-rail-card">
              <div className="coach-rail-header-row">
                <span className="coach-rail-title">Último treino</span>
                {latestSession && (
                  <button
                    type="button"
                    className="coach-rail-link-btn"
                    onClick={() => setActiveSubTab('history')}
                  >
                    Ver histórico
                  </button>
                )}
              </div>

              {latestSession ? (
                <div className="coach-rail-session">
                  <strong className="coach-exercise-name">{latestSession.dayName}</strong>
                  <span className="coach-muted-copy tabular-nums">
                    {formatDatePtBr(latestSession.date)} •{' '}
                    {formatDurationMinutes(latestSession.durationSeconds)} •{' '}
                    {formatVolumeDisplay(latestSession.totalVolumeKg, (n) =>
                      n.toLocaleString('pt-BR')
                    )}
                  </span>
                </div>
              ) : (
                <p className="coach-muted-copy">Nenhum treino concluído até o momento.</p>
              )}
            </div>

            <div className="coach-card coach-rail-card">
              <span className="coach-rail-title">Informações</span>
              <dl className="coach-rail-info-list">
                <div>
                  <dt>Entrada</dt>
                  <dd className="tabular-nums">{formatDatePtBr(student.joinedAt)}</dd>
                </div>
                {student.email && (
                  <div>
                    <dt>E-mail</dt>
                    <dd>{student.email}</dd>
                  </div>
                )}
                {student.phone && (
                  <div>
                    <dt>WhatsApp</dt>
                    <dd className="tabular-nums">+{student.phone}</dd>
                  </div>
                )}
              </dl>
            </div>
          </aside>
        </div>
      )}

      {/* Conteúdo: Histórico + Evolução de Cargas */}
      {activeSubTab === 'history' && (
        <section className="coach-section-stack">
          {exerciseProgression.length > 0 && (
            <div className="coach-card coach-day-card-clean">
              <div className="coach-day-card-header">
                <TrendingUp size={16} style={{ color: 'var(--coach-cobalt)' }} />
                <div>
                  <h3 className="coach-day-title">Evolução de Cargas</h3>
                  <span className="coach-muted-copy">
                    Carga máxima registrada e 1RM estimado (Epley) por exercício
                  </span>
                </div>
              </div>

              <div className="coach-progression-grid">
                {exerciseProgression.slice(0, 6).map((item) => {
                  const maxW = Math.max(...item.points.map((p) => p.bestWeightKg), 1);
                  return (
                    <div key={item.exerciseId} className="coach-progression-item">
                      <div className="coach-progression-top">
                        <strong className="coach-exercise-name">{item.exerciseName}</strong>
                        <span className="coach-progression-badge tabular-nums">
                          {item.latestWeightKg} kg
                        </span>
                      </div>
                      <div className="coach-progression-sub tabular-nums">
                        <span>1RM est.: {item.latestEstimated1RM} kg</span>
                        {item.deltaWeightKg !== 0 && (
                          <span className={item.deltaWeightKg > 0 ? 'status-emerald' : 'status-amber'}>
                            {item.deltaWeightKg > 0 ? '+' : ''}
                            {item.deltaWeightKg} kg
                          </span>
                        )}
                      </div>
                      <div className="coach-mini-bars" aria-hidden="true">
                        {item.points.slice(-6).map((pt, idx) => (
                          <span
                            key={`${pt.date}-${idx}`}
                            className="coach-mini-bar"
                            style={{
                              height: `${Math.max(22, Math.round((pt.bestWeightKg / maxW) * 100))}%`
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {student.recentSessions.length === 0 ? (
            <div className="coach-empty-state">
              <div className="coach-empty-icon" aria-hidden="true">
                <Calendar size={24} />
              </div>
              <h3>Nenhum treino concluído ainda</h3>
              <p>
                Assim que {student.name} finalizar treinos no NoxarFit, o histórico com cargas e séries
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
                          <span className="coach-inline-active-status">
                            <span className="coach-inline-dot" aria-hidden="true" />
                            <span>Concluído</span>
                          </span>
                          {session.effortFeedback && (
                            <span className="coach-badge-muted">
                              Esforço:{' '}
                              {session.effortFeedback === 'easy'
                                ? 'Fácil'
                                : session.effortFeedback === 'hard'
                                  ? 'Pesado'
                                  : 'Ideal'}
                            </span>
                          )}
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
                            <strong className="coach-exercise-name">
                              {formatExerciseDisplayName(ex.exerciseName)}
                            </strong>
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

      {/* Conteúdo: Avaliação Física & Basal */}
      {activeSubTab === 'assessment' && (
        <CoachAssessmentTab
          studentName={student.name}
          assessments={assessments}
          onAddAssessment={(assessment) => onAddAssessment(student.id, assessment)}
        />
      )}

      <AgonConfirmModal
        modal={confirmModal}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
