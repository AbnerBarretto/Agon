import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { ActiveWorkoutView } from './ActiveWorkoutView';
import { AgonCloudSync } from '../services/supabaseClient';
import { agonHistory } from '../utils/historyStack';
import type { RoutineDay } from '../types';

const sampleDay: RoutineDay = {
  id: 'day_1',
  name: 'Peito & Tríceps',
  exercises: [
    {
      exerciseId: 'supino-reto-barra',
      targetSets: 2,
      targetReps: 10,
      targetWeightKg: 60,
      restSeconds: 60
    }
  ],
  cardios: []
};

describe('ActiveWorkoutView', () => {
  beforeEach(() => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    window.history.replaceState(null, '', '/app');
    agonHistory.resetForTests();
    agonHistory.initialize();
  });

  it('opens set actions popup on set number click, adds warmup/extra sets, and deletes a set', () => {
    render(
      <ActiveWorkoutView
        routineDay={sampleDay}
        routineName="ABC"
        onFinish={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    // Abre o popup ao clicar no número da série 1
    fireEvent.click(screen.getByRole('button', { name: '1' }));
    expect(screen.getByText('Série 1')).toBeInTheDocument();

    // Adiciona série de aquecimento ("A")
    fireEvent.click(screen.getByRole('button', { name: /Adicionar série de aquecimento/i }));
    expect(screen.getByRole('button', { name: 'A' })).toBeInTheDocument();

    // Abre popup na série 2 e adiciona outra série
    fireEvent.click(screen.getByRole('button', { name: '2' }));
    fireEvent.click(screen.getByRole('button', { name: /Adicionar outra série/i }));
    expect(screen.getByRole('button', { name: '3' })).toBeInTheDocument();

    // Exclui a série de aquecimento ("A")
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    fireEvent.click(screen.getByRole('button', { name: /Excluir série/i }));
    expect(screen.queryByRole('button', { name: 'A' })).not.toBeInTheDocument();
  });

  it('completes a set, starts floating rest timer, and finishes workout', () => {
    const onFinish = vi.fn();
    render(
      <ActiveWorkoutView
        routineDay={sampleDay}
        routineName="ABC"
        onFinish={onFinish}
        onCancel={vi.fn()}
      />
    );

    const checkButtons = screen.getAllByLabelText(/Marcar série .* como concluída/i);
    fireEvent.click(checkButtons[0]);

    expect(screen.getByText('Descanso ativo')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Finalizar treino/i }));
    expect(screen.getByText('Treino concluído')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Salvar treino no histórico/i }));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('intercepts Browser Back to close inner popups first and protects active workout with discard confirmation', async () => {
    const onCancel = vi.fn();
    render(
      <ActiveWorkoutView
        routineDay={sampleDay}
        routineName="ABC"
        onFinish={vi.fn()}
        onCancel={onCancel}
      />
    );

    // 1. Open set options popup -> Back closes only the popup
    fireEvent.click(screen.getByRole('button', { name: '1' }));
    expect(screen.getByText('Série 1')).toBeInTheDocument();

    await act(async () => {
      window.history.back();
      await new Promise((r) => setTimeout(r, 25));
    });
    expect(screen.queryByText('Série 1')).not.toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();

    // 2. Open finish modal -> Back closes only the finish modal
    fireEvent.click(screen.getByRole('button', { name: /Finalizar treino/i }));
    expect(screen.getByText('Treino concluído')).toBeInTheDocument();

    await act(async () => {
      window.history.back();
      await new Promise((r) => setTimeout(r, 25));
    });
    expect(screen.queryByText('Treino concluído')).not.toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();

    // 3. Back on active workout opens "Descartar treino?" confirmation instead of losing session
    await act(async () => {
      window.history.back();
      await new Promise((r) => setTimeout(r, 25));
    });
    expect(screen.getByText('Descartar treino?')).toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();

    // 4. Back again dismisses "Descartar treino?" and keeps workout protected
    await act(async () => {
      window.history.back();
      await new Promise((r) => setTimeout(r, 25));
    });
    expect(screen.queryByText('Descartar treino?')).not.toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();

    // 5. Back again re-opens "Descartar treino?", and confirming exits the session
    await act(async () => {
      window.history.back();
      await new Promise((r) => setTimeout(r, 25));
    });
    expect(screen.getByText('Descartar treino?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Descartar sessão' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
