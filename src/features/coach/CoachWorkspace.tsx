import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Moon, Sun, Users } from 'lucide-react';
import type { Routine, UserProfile } from '../../types';
import type { ThemeMode } from '../../services/storage';
import {
  addCoachStudent,
  assignRoutineToStudent,
  getCoachStudents,
  removeCoachStudent
} from '../../infra/coachRepo';
import type { CoachStudent } from '../../services/coachEngine';
import { CoachStudentsView } from './CoachStudentsView';
import { CoachStudentProfileView } from './CoachStudentProfileView';
import { CoachRoutineEditor } from './CoachRoutineEditor';
import { CoachInviteModal } from './CoachInviteModal';
import logoLight from '../../assets/logo-light.png';
import logoDark from '../../assets/logo-dark.png';

interface CoachWorkspaceProps {
  currentUser: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSwitchToStudentMode: () => void;
}

type CoachScreen = 'students' | 'profile' | 'editor';

export const CoachWorkspace: React.FC<CoachWorkspaceProps> = ({
  currentUser,
  theme,
  onToggleTheme,
  onSwitchToStudentMode
}) => {
  const coachName = currentUser.name || 'Personal';
  const [students, setStudents] = useState<CoachStudent[]>(() => getCoachStudents(coachName));
  const [screen, setScreen] = useState<CoachScreen>('students');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [isInviteOpen, setIsInviteOpen] = useState(false);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const handleOpenStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    setScreen('profile');
  };

  const handleAddManualStudent = (input: { name: string; phone?: string; email?: string }) => {
    setStudents((prev) => addCoachStudent(prev, input));
  };

  const handleRemoveStudent = (studentId: string) => {
    setStudents((prev) => removeCoachStudent(prev, studentId));
    setSelectedStudentId(null);
    setScreen('students');
  };

  const handleSaveStudentRoutine = (routine: Routine) => {
    if (!selectedStudentId) return;
    setStudents((prev) =>
      assignRoutineToStudent(prev, selectedStudentId, routine, coachName)
    );
    setScreen('profile');
  };

  return (
    <div className="coach-shell">
      {/* Sidebar Desktop (estilo Hevy Coach / TrueCoach) */}
      <aside className="coach-sidebar" aria-label="Navegação do Modo Personal">
        <div className="coach-sidebar-brand">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img
              src={theme === 'dark' ? logoDark : logoLight}
              alt="Agon"
              style={{ width: '32px', height: '32px', borderRadius: '8px', objectFit: 'cover' }}
            />
            <div>
              <span className="agon-brand-title" style={{ display: 'block', lineHeight: 1.1 }}>
                Agon
              </span>
              <span className="coach-sidebar-badge">Personal</span>
            </div>
          </div>
        </div>

        <nav className="coach-sidebar-nav">
          <button
            type="button"
            className="coach-nav-item active"
            onClick={() => {
              setSelectedStudentId(null);
              setScreen('students');
            }}
          >
            <Users size={18} />
            <span>Alunos</span>
          </button>

          <button
            type="button"
            className="coach-nav-item"
            onClick={onSwitchToStudentMode}
          >
            <ArrowLeftRight size={18} />
            <span>Voltar aos meus treinos</span>
          </button>
        </nav>

        <div className="coach-sidebar-footer">
          <div style={{ minWidth: 0 }}>
            <strong className="coach-footer-name">{coachName}</strong>
            <span className="coach-footer-role">Modo Personal</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
            title={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
          >
            {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>
        </div>
      </aside>

      {/* Topbar Mobile (< 900px) */}
      <header className="coach-mobile-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
          <img
            src={theme === 'dark' ? logoDark : logoLight}
            alt="Agon"
            style={{ width: '30px', height: '30px', borderRadius: '8px', objectFit: 'cover' }}
          />
          <span className="agon-brand-title">Agon</span>
          <span className="coach-sidebar-badge">Personal</span>
        </div>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
        >
          {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
        </button>
      </header>

      {/* Área Principal */}
      <main className="coach-main">
        {screen === 'students' && (
          <CoachStudentsView
            students={students}
            onSelectStudent={handleOpenStudent}
            onOpenInviteModal={() => setIsInviteOpen(true)}
          />
        )}

        {screen === 'profile' && selectedStudent && (
          <CoachStudentProfileView
            student={selectedStudent}
            onBack={() => {
              setSelectedStudentId(null);
              setScreen('students');
            }}
            onEditRoutine={() => setScreen('editor')}
            onRemoveStudent={handleRemoveStudent}
          />
        )}

        {screen === 'editor' && selectedStudent && (
          <CoachRoutineEditor
            student={selectedStudent}
            coachName={coachName}
            onSave={handleSaveStudentRoutine}
            onCancel={() => setScreen('profile')}
          />
        )}
      </main>

      {/* Barra Inferior Mobile (< 900px) */}
      <nav className="coach-mobile-bottom-nav" aria-label="Navegação mobile do Modo Personal">
        <button
          type="button"
          className="bottom-nav-item active"
          onClick={() => {
            setSelectedStudentId(null);
            setScreen('students');
          }}
        >
          <Users size={20} />
          <span>Alunos</span>
        </button>

        <button
          type="button"
          className="bottom-nav-item"
          onClick={onSwitchToStudentMode}
        >
          <ArrowLeftRight size={20} />
          <span>Meus treinos</span>
        </button>
      </nav>

      {isInviteOpen && (
        <CoachInviteModal
          coachName={coachName}
          onClose={() => setIsInviteOpen(false)}
          onAddManualStudent={handleAddManualStudent}
        />
      )}
    </div>
  );
};
