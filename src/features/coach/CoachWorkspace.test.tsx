import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CoachWorkspace } from './CoachWorkspace';
import { I18nProvider } from '../../i18n';
import type { UserProfile } from '../../types';

const mockCoachUser: UserProfile = {
  id: 'coach_1',
  email: 'personal@agon.app',
  name: 'Abner Personal',
  currentStreakDays: 4,
  highestStreakDays: 10,
  missesThisWeek: 0,
  currentWeekNumber: 52,
  currentYear: 2026,
  createdAt: '2026-01-01T00:00:00.000Z'
};

describe('CoachWorkspace MVP', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('supports student filtering, invite modal + manual student creation, profile tabs, and routine editing with coach note', () => {
    const onSwitchToStudentMode = vi.fn();
    const onToggleTheme = vi.fn();

    render(
      <I18nProvider>
        <CoachWorkspace
          currentUser={mockCoachUser}
          theme="dark"
          onToggleTheme={onToggleTheme}
          onSwitchToStudentMode={onSwitchToStudentMode}
        />
      </I18nProvider>
    );

    // Screen 1: Lista de Alunos
    expect(screen.getByText('Meus Alunos')).toBeInTheDocument();
    expect(screen.getByText('Lucas Ferreira')).toBeInTheDocument();
    expect(screen.getByText('Camila Rocha')).toBeInTheDocument();

    // Mini-Dashboard clickable card filter: Sem ficha
    fireEvent.click(screen.getByRole('tab', { name: /Sem ficha/i }));
    expect(screen.getByText('Camila Rocha')).toBeInTheDocument();
    expect(screen.queryByText('Lucas Ferreira')).not.toBeInTheDocument();

    // Reset filter clicking Alunos ativos card
    fireEvent.click(screen.getByRole('tab', { name: /Alunos ativos/i }));

    // Sidebar status card & navigation to Atividade + Modelos (Em breve) + Settings modal
    expect(screen.getByText('Plano Grátis')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /^Atividade$/i })[0]);
    expect(screen.getByText(/Últimos treinos concluídos pelos seus alunos/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Modelos/i }));
    expect(screen.getByText('Modelos de Fichas')).toBeInTheDocument();
    expect(screen.getByText('PPL Hipertrofia 3x')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Exercícios/i }));
    expect(screen.getByText('Biblioteca de Exercícios')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /Configurações do perfil profissional/i })[0]);
    expect(screen.getByText('Perfil Profissional')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/CREF/i), { target: { value: 'CREF 999999-G/SP' } });
    fireEvent.click(screen.getByRole('button', { name: /Salvar perfil/i }));
    expect(screen.getByText('CREF 999999-G/SP')).toBeInTheDocument();

    // Return to Alunos tab
    fireEvent.click(screen.getAllByRole('button', { name: /^Alunos$/i })[0]);

    // Invite modal + manual add
    fireEvent.click(screen.getAllByRole('button', { name: /Convidar aluno/i })[0]);
    expect(screen.getByText('Link único de convite')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Copiar link/i }));
    expect(screen.getByText('Copiado')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /cadastrar aluno manualmente/i }));
    fireEvent.change(screen.getByPlaceholderText(/Nome do aluno/i), {
      target: { value: 'Bruno Alves' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar aluno' }));
    expect(screen.getByText('Bruno Alves')).toBeInTheDocument();

    // Screen 2: Open Lucas Ferreira profile & switch to History
    fireEvent.click(screen.getByText('Lucas Ferreira'));
    expect(screen.getByText('Hipertrofia PPL 3x')).toBeInTheDocument();
    expect(screen.getByLabelText('Estrutura protegida')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Histórico/i }));
    expect(screen.getByText('Evolução de Cargas')).toBeInTheDocument();
    const firstSessionBtn = screen.getByRole('button', { name: /Treino A - Push/i });
    fireEvent.click(firstSessionBtn);
    expect(screen.getByText(/S1: 70kg × 10/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Avaliação/i }));
    expect(screen.getByText('Avaliação Física & Basal')).toBeInTheDocument();
    expect(screen.getByText('Taxa Metabólica Basal')).toBeInTheDocument();

    // Screen 3: Edit routine & add Coach Note
    fireEvent.click(screen.getByRole('tab', { name: 'Ficha Ativa' }));
    fireEvent.click(screen.getByRole('button', { name: /Editar ficha/i }));
    expect(screen.getByText('Editar ficha do aluno')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Adicionar dia/i }));
    fireEvent.click(screen.getByRole('button', { name: /Adicionar exercício/i }));
    const catalogButtons = screen.getAllByRole('button').filter((b) => b.className.includes('coach-catalog-item'));
    fireEvent.click(catalogButtons[0]);

    const noteInputs = screen.getAllByPlaceholderText(/Controlar a descida em 3s/i);
    fireEvent.change(noteInputs[0], {
      target: { value: 'Executar com 2s de pausa embaixo' }
    });

    fireEvent.click(screen.getByRole('button', { name: /Salvar e publicar ficha/i }));
    expect(screen.getByText('Executar com 2s de pausa embaixo')).toBeInTheDocument();

    // Sidebar quick-search client jump (Hevy Coach style)
    const sidebarSearchInput = screen.getByLabelText(/Busca rápida de alunos na barra lateral/i);
    fireEvent.change(sidebarSearchInput, { target: { value: 'Mariana' } });
    fireEvent.click(screen.getByRole('option', { name: /Mariana Costa/i }));
    expect(screen.getByText('Upper / Lower Feminino')).toBeInTheDocument();

    // Return to Alunos tab
    fireEvent.click(screen.getAllByRole('button', { name: /^Alunos$/i })[0]);

    // Switch back to Student Mode via lower sidebar button
    fireEvent.click(screen.getAllByRole('button', { name: /Voltar aos meus treinos/i })[0]);
    expect(onSwitchToStudentMode).toHaveBeenCalledTimes(1);
  });
});
