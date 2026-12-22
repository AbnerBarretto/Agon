import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { WorkoutTab } from './WorkoutTab';
import { AgonStorageService } from '../services/storage';
import { AgonCloudSync } from '../services/supabaseClient';

describe('WorkoutTab', () => {
  beforeEach(() => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    AgonStorageService.initializeDefaults();
  });

  it('shows confirmation modal before starting a workout and starts on Continuar', () => {
    const user = AgonStorageService.registerUser('Lucas', 'lucas@agon.app', '123456');

    render(
      <WorkoutTab
        currentUser={user}
        onWorkoutCompleted={vi.fn()}
        onNavigateToRoutines={vi.fn()}
      />
    );

    expect(screen.getByText('Olá, Lucas')).toBeInTheDocument();
    expect(screen.getByText('Treinos')).toBeInTheDocument();
    expect(screen.getByText('Tempo')).toBeInTheDocument();
    expect(screen.getByText('Volume')).toBeInTheDocument();

    // Clicar no card sugerido abre o modal de confirmação sem iniciar ainda
    fireEvent.click(screen.getByText('Toque para iniciar →'));
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();

    // Cancelar fecha sem iniciar
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument();

    // Confirmar inicia a sessão ativa
    fireEvent.click(screen.getByText('Toque para iniciar →'));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByRole('button', { name: /Finalizar treino/i })).toBeInTheDocument();
  });

  it('displays the in-app streak alert banner when inactive and supports CTA + dismiss', () => {
    const user = AgonStorageService.registerUser('Abner', 'abner@agon.app', '123456');
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    const oldDateKey = `${threeDaysAgo.getFullYear()}-${String(threeDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(threeDaysAgo.getDate()).padStart(2, '0')}`;
    const inactiveUser = {
      ...user,
      currentStreakDays: 5,
      lastWorkoutDate: oldDateKey
    };
    AgonStorageService.setCurrentUser(inactiveUser);

    render(
      <WorkoutTab
        currentUser={inactiveUser}
        onWorkoutCompleted={vi.fn()}
        onNavigateToRoutines={vi.fn()}
      />
    );

    const statusBanner = screen.getByRole('status');
    expect(statusBanner).toBeInTheDocument();

    // CTA opens start confirmation modal
    fireEvent.click(screen.getByRole('button', { name: 'Treinar agora' }));
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    // Dismiss button hides banner
    fireEvent.click(screen.getByRole('button', { name: 'Dispensar aviso' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
