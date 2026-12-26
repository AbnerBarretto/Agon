import React, { useMemo, useState } from 'react';
import { ChevronRight, Flame, Plus, Search, Users } from 'lucide-react';
import {
  countActiveStudents,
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

const FILTER_OPTIONS: { id: CoachStudentFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'trained_today', label: 'Treinaram hoje' },
  { id: 'inactive_3d', label: 'Inativos +3d' },
  { id: 'no_routine', label: 'Sem ficha' }
];

export const CoachStudentsView: React.FC<CoachStudentsViewProps> = ({
  students,
  onSelectStudent,
  onOpenInviteModal
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<CoachStudentFilter>('all');
  const todayIso = formatDateKey(new Date());

  const activeCount = useMemo(
    () => countActiveStudents(students, todayIso),
    [students, todayIso]
  );

  const filteredStudents = useMemo(
    () => filterCoachStudents(students, searchQuery, activeFilter, todayIso),
    [students, searchQuery, activeFilter, todayIso]
  );

  return (
    <div className="coach-page">
      {/* Header estilo Hevy Coach */}
      <header className="coach-page-header">
        <div>
          <h1 className="coach-page-title">Meus Alunos</h1>
          <p className="coach-page-subtitle tabular-nums">
            {activeCount} {activeCount === 1 ? 'aluno ativo' : 'alunos ativos'} • {students.length}{' '}
            {students.length === 1 ? 'vinculado' : 'vinculados'}
          </p>
        </div>

        <button
          type="button"
          className="coach-btn-cobalt"
          onClick={onOpenInviteModal}
        >
          <Plus size={18} strokeWidth={2.5} />
          <span>Convidar aluno</span>
        </button>
      </header>

      {/* Busca + Filtros em Pílula */}
      <section className="coach-toolbar" aria-label="Busca e filtros de alunos">
        <div className="coach-search-wrap">
          <Search size={16} className="coach-search-icon" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar aluno por nome ou ficha..."
            className="coach-input coach-search-input"
            aria-label="Buscar aluno"
          />
        </div>

        <div className="coach-filter-pills" role="tablist" aria-label="Filtros rápidos">
          {FILTER_OPTIONS.map((option) => {
            const isActive = activeFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveFilter(option.id)}
                className={`coach-filter-pill ${isActive ? 'active' : ''}`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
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
