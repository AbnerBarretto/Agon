import React, { useMemo } from 'react';
import { Activity, Calendar, ChevronRight, Clock } from 'lucide-react';
import {
  buildCoachActivityFeed,
  getStudentInitials,
  type CoachStudent
} from '../../services/coachEngine';
import { formatVolumeDisplay } from '../../utils/volumeFormat';

interface CoachActivityViewProps {
  students: CoachStudent[];
  onSelectStudent: (studentId: string) => void;
}

function formatDatePtBr(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function formatDurationMinutes(durationSeconds: number): string {
  const mins = Math.max(1, Math.round(durationSeconds / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${h}h ${rem}min` : `${h}h`;
}

export const CoachActivityView: React.FC<CoachActivityViewProps> = ({
  students,
  onSelectStudent
}) => {
  const feed = useMemo(() => buildCoachActivityFeed(students), [students]);

  return (
    <div className="coach-page">
      <header className="coach-page-header">
        <div>
          <h1 className="coach-page-title">Atividade</h1>
          <p className="coach-page-subtitle">
            Últimos treinos concluídos pelos seus alunos em ordem cronológica.
          </p>
        </div>
      </header>

      {feed.length === 0 ? (
        <div className="coach-empty-state">
          <div className="coach-empty-icon" aria-hidden="true">
            <Activity size={24} />
          </div>
          <h3>Nenhuma atividade recente</h3>
          <p>
            Quando seus alunos concluírem treinos no NoxarFit, o resumo de carga, volume e duração
            aparecerá aqui automaticamente.
          </p>
        </div>
      ) : (
        <div className="coach-student-list">
          {feed.map(({ studentId, studentName, session }) => (
            <button
              key={session.id}
              type="button"
              className="coach-student-card"
              onClick={() => onSelectStudent(studentId)}
            >
              <div className="coach-student-identity">
                <div className="coach-avatar" aria-hidden="true">
                  {getStudentInitials(studentName)}
                </div>
                <div className="coach-student-name-col">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <strong className="coach-student-name">{studentName}</strong>
                    <span className="coach-badge-emerald">Concluído</span>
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
                  <span className="coach-student-routine">{session.dayName}</span>
                </div>
              </div>

              <div className="coach-student-metrics tabular-nums">
                <div className="coach-metric-block">
                  <span className="coach-metric-label">Data</span>
                  <span className="coach-status-text status-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={13} /> {formatDatePtBr(session.date)}
                  </span>
                </div>

                <div className="coach-metric-block">
                  <span className="coach-metric-label">Duração • Volume</span>
                  <span className="coach-status-text" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Clock size={13} /> {formatDurationMinutes(session.durationSeconds)} •{' '}
                    {formatVolumeDisplay(session.totalVolumeKg, (n) => n.toLocaleString('pt-BR'))}
                  </span>
                </div>

                <ChevronRight size={18} className="coach-chevron" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
