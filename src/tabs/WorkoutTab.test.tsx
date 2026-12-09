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
});
