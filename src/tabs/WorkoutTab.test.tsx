import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { WorkoutTab } from './WorkoutTab';
import { AgonStorageService } from '../services/storage';
import { AgonCloudSync } from '../services/supabaseClient';

describe('WorkoutTab', () => {
  beforeEach(() => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    AgonStorageService.initializeDefaults();
  });

  afterEach(() => {
    vi.useRealTimers();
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

  it('displays the in-app streak alert banner when streak is active and supports CTA + dismiss', () => {
    // Wednesday Dec 23, 2026: Mon(21) & Tue(22) missed = 2 misses (0 shields left, streak still active today)
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-23T12:00:00'));

    const user = AgonStorageService.registerUser('Abner', 'abner@agon.app', '123456');
    const activeStreakUser = {
      ...user,
      currentStreakDays: 5,
      lastWorkoutDate: '2026-12-20'
    };
    AgonStorageService.setCurrentUser(activeStreakUser);

    render(
      <WorkoutTab
        currentUser={activeStreakUser}
        onWorkoutCompleted={vi.fn()}
        onNavigateToRoutines={vi.fn()}
      />
    );

    const statusBanner = screen.getByRole('status');
    expect(statusBanner).toBeInTheDocument();

    // Tap floating mascot to open compact speech bubble, then click CTA
    fireEvent.click(screen.getByRole('button', { name: /pode acabar hoje/i }));
    fireEvent.click(screen.getByRole('button', { name: /Treinar agora/i }));
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    // Minimalist X button hides floating mascot
    fireEvent.click(screen.getByRole('button', { name: 'Dispensar aviso' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('hides the in-app streak alert banner when the streak has already ended', () => {
    // Thursday Dec 24, 2026: Mon(21), Tue(22), Wed(23) all missed = 3 misses -> streak ended
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-24T12:00:00'));

    const user = AgonStorageService.registerUser('Abner', 'abner@agon.app', '123456');
    const endedStreakUser = {
      ...user,
      currentStreakDays: 5,
      lastWorkoutDate: '2026-12-20'
    };
    AgonStorageService.setCurrentUser(endedStreakUser);

    render(
      <WorkoutTab
        currentUser={endedStreakUser}
        onWorkoutCompleted={vi.fn()}
        onNavigateToRoutines={vi.fn()}
      />
    );

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
