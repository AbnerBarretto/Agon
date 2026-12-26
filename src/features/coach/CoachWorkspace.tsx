import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  ClipboardList,
  Dumbbell,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Users
} from 'lucide-react';
import type { Routine, UserProfile } from '../../types';
import type { ThemeMode } from '../../services/storage';
import {
  addCoachStudent,
  assignRoutineToStudent,
  getCoachProfileSettings,
  getCoachStudents,
  removeCoachStudent,
  saveCoachProfileSettings
} from '../../infra/coachRepo';
import {
  computePlanUsagePercent,
  countActiveStudents,
  getStudentInitials,
  type CoachNavSection,
  type CoachProfileSettings,
  type CoachStudent
} from '../../services/coachEngine';
import { formatDateKey } from '../../services/dateUtils';
import { CoachStudentsView } from './CoachStudentsView';
import { CoachStudentProfileView } from './CoachStudentProfileView';
import { CoachRoutineEditor } from './CoachRoutineEditor';
import { CoachInviteModal } from './CoachInviteModal';
import { CoachActivityView } from './CoachActivityView';
import { CoachSettingsModal } from './CoachSettingsModal';
import logoLight from '../../assets/logo-light.png';
import logoDark from '../../assets/logo-dark.png';

interface CoachWorkspaceProps {
  currentUser: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSwitchToStudentMode: () => void;
}

type CoachScreen = 'students' | 'profile' | 'editor';

interface SidebarNavItem {
  id: CoachNavSection;
  label: string;
  icon: React.ReactNode;
  comingSoon?: boolean;
}

export const CoachWorkspace: React.FC<CoachWorkspaceProps> = ({
  currentUser,
  theme,
  onToggleTheme,
  onSwitchToStudentMode
}) => {
  const coachName = currentUser.name || 'Personal';
  const [students, setStudents] = useState<CoachStudent[]>(() => getCoachStudents(coachName));
  const [coachSettings, setCoachSettings] = useState<CoachProfileSettings>(() =>
    getCoachProfileSettings()
  );
  const [activeNav, setActiveNav] = useState<CoachNavSection>('students');
  const [screen, setScreen] = useState<CoachScreen>('students');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');

  const sidebarSearchMatches = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return [];
    return students
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.activeRoutine?.name.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 6);
  }, [students, sidebarSearch]);

  const todayIso = formatDateKey(new Date());
  const activeStudentsCount = useMemo(
    () => countActiveStudents(students, todayIso),
    [students, todayIso]
  );
  const planUsagePct = useMemo(
    () => computePlanUsagePercent(activeStudentsCount, coachSettings.studentLimit),
    [activeStudentsCount, coachSettings.studentLimit]
  );

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const navItems: SidebarNavItem[] = [
    { id: 'students', label: 'Alunos', icon: <Users size={18} /> },
    { id: 'templates', label: 'Modelos', icon: <ClipboardList size={18} />, comingSoon: true },
    { id: 'activity', label: 'Atividade', icon: <Activity size={18} /> },
    { id: 'exercises', label: 'Exercícios', icon: <Dumbbell size={18} />, comingSoon: true }
  ];

  const handleSelectNav = (section: CoachNavSection) => {
    setActiveNav(section);
    if (section === 'students') {
      setSelectedStudentId(null);
      setScreen('students');
    }
  };

  const handleOpenStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    setActiveNav('students');
    setScreen('profile');
    setSidebarSearch('');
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

  const handleSaveSettings = (next: CoachProfileSettings) => {
    saveCoachProfileSettings(next);
    setCoachSettings(next);
  };

  return (
    <div className="coach-shell">
      {/* Sidebar Desktop (flex-col h-screen justify-between) */}
      <aside className="coach-sidebar" aria-label="Navegação do Modo Personal">
        {/* 1. Cabeçalho da Sidebar (contraste escuro estilo Hevy Coach) */}
        <div className="coach-sidebar-brand">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img
              src={logoDark}
              alt="NoxarFit"
              style={{ width: '32px', height: '32px', borderRadius: '8px', objectFit: 'contain' }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span className="coach-sidebar-title">
                NoxarFit
              </span>
              <span className="coach-sidebar-badge">Personal</span>
            </div>
          </div>
        </div>

        {/* Busca rápida de alunos direto na Sidebar (estilo Hevy Coach) */}
        <div className="coach-sidebar-search-box">
          <Search size={15} className="coach-sidebar-search-icon" aria-hidden="true" />
          <input
            type="search"
            value={sidebarSearch}
            onChange={(e) => setSidebarSearch(e.target.value)}
            placeholder="Buscar aluno..."
            aria-label="Busca rápida de alunos na barra lateral"
            className="coach-sidebar-search-input"
          />

          {sidebarSearch.trim().length > 0 && (
            <div className="coach-sidebar-search-dropdown" role="listbox" aria-label="Resultados da busca rápida">
              {sidebarSearchMatches.length === 0 ? (
                <span className="coach-sidebar-search-empty">Nenhum aluno encontrado</span>
              ) : (
                sidebarSearchMatches.map((student) => (
                  <button
                    key={student.id}
                    type="button"
                    role="option"
                    aria-selected={selectedStudentId === student.id}
                    className="coach-sidebar-search-result"
                    onClick={() => handleOpenStudent(student.id)}
                  >
                    <span className="coach-mini-avatar" aria-hidden="true">
                      {getStudentInitials(student.name)}
                    </span>
                    <span className="coach-sidebar-search-name">{student.name}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* 2. Navegação Principal (apenas abas de trabalho) */}
        <nav className="coach-sidebar-nav" aria-label="Abas do Personal">
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`coach-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleSelectNav(item.id)}
              >
                <span className="coach-nav-item-left">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.comingSoon && <span className="coach-soon-badge">Em breve</span>}
              </button>
            );
          })}
        </nav>

        {/* 3. Bloco de Status & Troca de Modo (acima do rodapé) */}
        <div className="coach-sidebar-lower">
          <div className="coach-status-card">
            <div className="coach-status-card-top">
              <span className="coach-status-plan">{coachSettings.planName}</span>
              <span className="coach-status-count tabular-nums">
                {activeStudentsCount} de {coachSettings.studentLimit} alunos
              </span>
            </div>

            <div className="coach-progress-track" aria-hidden="true">
              <div
                className="coach-progress-fill"
                style={{ width: `${planUsagePct}%` }}
              />
            </div>

            <button
              type="button"
              className="coach-status-invite-link"
              onClick={() => setIsInviteOpen(true)}
            >
              <Plus size={14} />
              <span>Convidar aluno</span>
            </button>
          </div>

          <button
            type="button"
            className="coach-mode-return-btn"
            onClick={onSwitchToStudentMode}
          >
            <ArrowLeftRight size={16} />
            <span>Voltar aos meus treinos</span>
          </button>

          {/* 4. Rodapé da Sidebar (Fixo na base) */}
          <div className="coach-sidebar-footer">
            <div style={{ minWidth: 0 }}>
              <strong className="coach-footer-name">{coachName}</strong>
              <span className="coach-footer-role">
                {coachSettings.cref ? coachSettings.cref : 'Modo Personal'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
              <button
                type="button"
                className="coach-sidebar-icon-btn"
                onClick={() => setIsSettingsOpen(true)}
                aria-label="Configurações do perfil profissional"
                title="Configurações do perfil profissional"
              >
                <Settings size={17} />
              </button>

              <button
                type="button"
                className="coach-sidebar-icon-btn"
                onClick={onToggleTheme}
                aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
                title={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
              >
                {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Topbar Mobile (< 900px) */}
      <header className="coach-mobile-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
          <img
            src={theme === 'dark' ? logoDark : logoLight}
            alt="NoxarFit"
            style={{ width: '30px', height: '30px', borderRadius: '8px', objectFit: 'contain' }}
          />
          <span className="agon-brand-title">NoxarFit</span>
          <span className="coach-sidebar-badge">Personal</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            className="icon-btn"
            onClick={onSwitchToStudentMode}
            aria-label="Voltar aos meus treinos"
            title="Voltar aos meus treinos"
          >
            <ArrowLeftRight size={17} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setIsSettingsOpen(true)}
            aria-label="Configurações do perfil profissional"
            title="Configurações"
          >
            <Settings size={17} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
          >
            {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>
        </div>
      </header>

      {/* Área Principal */}
      <main className="coach-main">
        {activeNav === 'students' && screen === 'students' && (
          <CoachStudentsView
            students={students}
            onSelectStudent={handleOpenStudent}
            onOpenInviteModal={() => setIsInviteOpen(true)}
          />
        )}

        {activeNav === 'students' && screen === 'profile' && selectedStudent && (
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

        {activeNav === 'students' && screen === 'editor' && selectedStudent && (
          <CoachRoutineEditor
            student={selectedStudent}
            coachName={coachName}
            onSave={handleSaveStudentRoutine}
            onCancel={() => setScreen('profile')}
          />
        )}

        {activeNav === 'activity' && (
          <CoachActivityView
            students={students}
            onSelectStudent={handleOpenStudent}
          />
        )}

        {activeNav === 'templates' && (
          <div className="coach-page">
            <header className="coach-page-header">
              <div>
                <h1 className="coach-page-title">Modelos de Fichas</h1>
                <p className="coach-page-subtitle">
                  Biblioteca de rotinas reutilizáveis para prescrever em 1 clique.
                </p>
              </div>
              <span className="coach-soon-badge">Em breve</span>
            </header>
            <div className="coach-empty-state">
              <div className="coach-empty-icon" aria-hidden="true">
                <ClipboardList size={24} />
              </div>
              <h3>Biblioteca de modelos em desenvolvimento</h3>
              <p>
                Em breve você poderá salvar seus templates favoritos (PPL, Upper/Lower, Full Body)
                e atribuir a qualquer aluno com um clique.
              </p>
            </div>
          </div>
        )}

        {activeNav === 'exercises' && (
          <div className="coach-page">
            <header className="coach-page-header">
              <div>
                <h1 className="coach-page-title">Biblioteca de Exercícios</h1>
                <p className="coach-page-subtitle">
                  Consulte e crie exercícios personalizados com suas notas padrão.
                </p>
              </div>
              <span className="coach-soon-badge">Em breve</span>
            </header>
            <div className="coach-empty-state">
              <div className="coach-empty-icon" aria-hidden="true">
                <Dumbbell size={24} />
              </div>
              <h3>Gestão de exercícios do Personal em breve</h3>
              <p>
                Por enquanto, todo o catálogo do NoxarFit já está disponível direto no editor de ficha de
                cada aluno.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Barra Inferior Mobile (< 900px) */}
      <nav className="coach-mobile-bottom-nav" aria-label="Navegação mobile do Modo Personal">
        <button
          type="button"
          className={`bottom-nav-item ${activeNav === 'students' ? 'active' : ''}`}
          onClick={() => handleSelectNav('students')}
        >
          <Users size={20} />
          <span>Alunos</span>
        </button>

        <button
          type="button"
          className={`bottom-nav-item ${activeNav === 'activity' ? 'active' : ''}`}
          onClick={() => handleSelectNav('activity')}
        >
          <Activity size={20} />
          <span>Atividade</span>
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

      {isSettingsOpen && (
        <CoachSettingsModal
          settings={coachSettings}
          activeStudentsCount={activeStudentsCount}
          onSave={handleSaveSettings}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
    </div>
  );
};
