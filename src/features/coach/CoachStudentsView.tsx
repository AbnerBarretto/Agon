import React, { useMemo, useState } from 'react';
import { ChevronRight, Flame, Plus, Search, Users } from 'lucide-react';
import {
  computeCoachDashboardCounts,
  filterCoachStudents,
  formatLastWorkoutLabel,
  getDaysSinceDate,
  getStudentInitials,
  getStudentStatus,
  type CoachStudent,
  type CoachStudentFilter
} from '../../services/coachEngine';
import { formatDateKey } from '../../services/dateUtils';

interface CoachStudentsViewProps {
  students: CoachStudent[];
  onSelectStudent: (studentId: string) => void;
  onOpenInviteModal: () => void;
}

export const CoachStudentsView: React.FC<CoachStudentsViewProps> = ({
  students,
  onSelectStudent,
  onOpenInviteModal
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<CoachStudentFilter>('all');
  const todayIso = formatDateKey(new Date());

  const counts = useMemo(
    () => computeCoachDashboardCounts(students, todayIso),
    [students, todayIso]
  );

  const filteredStudents = useMemo(
    () => filterCoachStudents(students, searchQuery, activeFilter, todayIso),
    [students, searchQuery, activeFilter, todayIso]
  );

  const kpiCards: {
    id: CoachStudentFilter;
    label: string;
    value: number;
    tone: 'cobalt' | 'emerald' | 'amber' | 'neutral';
    sampleStudents: CoachStudent[];
  }[] = useMemo(
    () => [
      {
        id: 'all',
        label: 'Alunos ativos',
        value: counts.active,
        tone: 'cobalt',
        sampleStudents: students.filter((s) => s.activeRoutine !== null)
      },
      {
        id: 'trained_today',
        label: 'Treinaram hoje',
        value: counts.trainedToday,
        tone: 'emerald',
        sampleStudents: filterCoachStudents(students, '', 'trained_today', todayIso)
      },
      {
        id: 'inactive_3d',
        label: 'Inativos (+3 dias)',
        value: counts.inactive3d,
        tone: 'amber',
        sampleStudents: filterCoachStudents(students, '', 'inactive_3d', todayIso)
      },
      {
        id: 'no_routine',
        label: 'Sem ficha',
        value: counts.noRoutine,
        tone: 'neutral',
        sampleStudents: filterCoachStudents(students, '', 'no_routine', todayIso)
      }
    ],
    [counts, students, todayIso]
  );

  const handleToggleFilter = (filterId: CoachStudentFilter) => {
    setActiveFilter((prev) => (prev === filterId && filterId !== 'all' ? 'all' : filterId));
  };

  return (
    <div className="coach-page">
      {/* Header estilo Hevy Coach: título à esquerda + busca inline & botão Convidar à direita */}
      <header className="coach-page-header">
        <div>
          <h1 className="coach-page-title">Meus Alunos</h1>
          <p className="coach-page-subtitle tabular-nums">
            {counts.active} {counts.active === 1 ? 'aluno ativo' : 'alunos ativos'} • {students.length}{' '}
            {students.length === 1 ? 'vinculado' : 'vinculados'}
          </p>
        </div>

        <div className="coach-header-actions">
          <div className="coach-search-wrap coach-header-search">
            <Search size={16} className="coach-search-icon" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar aluno..."
              className="coach-input coach-search-input"
              aria-label="Buscar aluno"
            />
          </div>

          <button
            type="button"
            className="coach-btn-cobalt"
            onClick={onOpenInviteModal}
          >
            <Plus size={18} strokeWidth={2.5} />
            <span>Convidar aluno</span>
          </button>
        </div>
      </header>

      {/* Mini-Dashboard estilo Hevy Coach: 4 cards horizontais clicáveis com avatares empilhados */}
      <section className="coach-kpi-grid" role="tablist" aria-label="Resumo e filtros rápidos de alunos">
        {kpiCards.map((card) => {
          const isSelected = activeFilter === card.id;
          const visibleAvatars = card.sampleStudents.slice(0, 3);
          const extraCount = Math.max(0, card.sampleStudents.length - visibleAvatars.length);

          return (
            <button
              key={card.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleToggleFilter(card.id)}
              className={`coach-kpi-card coach-kpi-card--${card.tone} ${isSelected ? 'selected' : ''}`}
            >
              <div className="coach-kpi-card-top">
                <span className="coach-kpi-label">{card.label}</span>
                <ChevronRight size={15} className="coach-kpi-chevron" aria-hidden="true" />
              </div>

              <div className="coach-kpi-card-bottom">
                <strong className="coach-kpi-value tabular-nums">{card.value}</strong>

                {visibleAvatars.length > 0 && (
                  <div className="coach-avatar-stack" aria-hidden="true">
                    {visibleAvatars.map((st) => (
                      <span key={st.id} className="coach-avatar-stack-item">
                        {getStudentInitials(st.name)}
                      </span>
                    ))}
                    {extraCount > 0 && (
                      <span className="coach-avatar-stack-extra tabular-nums">+{extraCount}</span>
                    )}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </section>

      {/* Lista / Cards de Alunos */}
      {filteredStudents.length === 0 ? (
        <div className="coach-empty-state">
          <div className="coach-empty-icon" aria-hidden="true">
            <Users size={24} />
          </div>
          <h3>Nenhum aluno encontrado</h3>
          <p>
            {students.length === 0
              ? 'Convide seu primeiro aluno para começar a prescrever fichas e acompanhar treinos.'
              : 'Tente ajustar o termo de busca ou o filtro selecionado.'}
          </p>
          {students.length === 0 && (
            <button type="button" className="coach-btn-cobalt" onClick={onOpenInviteModal}>
              <Plus size={17} />
              <span>Convidar aluno</span>
            </button>
          )}
        </div>
      ) : (
        <div className="coach-student-list">
          {filteredStudents.map((student) => {
            const daysSince = getDaysSinceDate(student.lastWorkoutDate, todayIso);
            const status = getStudentStatus(student, todayIso);
            const lastLabel = formatLastWorkoutLabel(daysSince);

            return (
              <button
                key={student.id}
                type="button"
                className="coach-student-card"
                onClick={() => onSelectStudent(student.id)}
              >
                <div className="coach-student-identity">
                  <div className="coach-avatar" aria-hidden="true">
                    {getStudentInitials(student.name)}
                  </div>
                  <div className="coach-student-name-col">
                    <strong className="coach-student-name">{student.name}</strong>
                    {student.activeRoutine ? (
                      <span className="coach-student-routine">{student.activeRoutine.name}</span>
                    ) : (
                      <span className="coach-badge-muted">Sem ficha</span>
                    )}
                  </div>
                </div>

                <div className="coach-student-metrics">
                  <div className="coach-metric-block">
                    <span className="coach-metric-label">Último treino</span>
                    <span
                      className={`coach-status-text tabular-nums ${
                        status === 'trained_today'
                          ? 'status-emerald'
                          : status === 'inactive_3d'
                            ? 'status-amber'
                            : 'status-muted'
                      }`}
                    >
                      {lastLabel}
                    </span>
                  </div>

                  <div className="coach-metric-block">
                    <span className="coach-metric-label">Streak</span>
                    <span className="coach-streak-pill tabular-nums">
                      <Flame
                        size={14}
                        style={{
                          color: student.currentStreakDays > 0 ? '#F59E0B' : 'var(--text-muted)'
                        }}
                      />
                      <span>
                        {student.currentStreakDays}{' '}
                        {student.currentStreakDays === 1 ? 'dia' : 'dias'}
                      </span>
                    </span>
                  </div>

                  <ChevronRight size={18} className="coach-chevron" aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
