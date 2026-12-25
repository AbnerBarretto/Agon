import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { ActiveWorkoutView } from './ActiveWorkoutView';
import { AgonStorageService } from '../services/storage';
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

  it('handles weight/reps edits, cardio tracking, rest bar controls, muscle modal, and finish inputs', () => {
    const dayWithCardio: RoutineDay = {
      ...sampleDay,
      cardios: [{ cardioId: 'esteira', name: 'Esteira', durationMinutes: 15, intensity: 'moderado' }],
    };
    const onFinish = vi.fn();

    render(
      <ActiveWorkoutView
        routineDay={dayWithCardio}
        routineName="ABC"
        onFinish={onFinish}
        onCancel={vi.fn()}
      />
    );

    // Edit weight & reps on set 1
    const weightInputs = screen.getAllByLabelText(/Carga da série/i);
    const repsInputs = screen.getAllByLabelText(/Repetições da série/i);
    fireEvent.change(weightInputs[0], { target: { value: '70' } });
    fireEvent.change(repsInputs[0], { target: { value: '8' } });

    // Quick add via Bottom Sheet
    fireEvent.click(screen.getByRole('button', { name: /Adicionar série$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Série de exercício/i }));

    // Open & close muscle modal by clicking exercise name
    fireEvent.click(screen.getByRole('button', { name: /^Supino Reto com Barra$/i }));
    expect(screen.getByText('Foco principal')).toBeInTheDocument();
    const overlay = document.querySelector('.modal-overlay');
    if (overlay) fireEvent.click(overlay);

    // Complete set 1 -> triggers rest bar -> test +15s, -15s, and skip
    const checkButtons = screen.getAllByLabelText(/Marcar série .* como concluída/i);
    fireEvent.click(checkButtons[0]);
    expect(screen.getByText('Descanso ativo')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '+15s' }));
    fireEvent.click(screen.getByRole('button', { name: '-15s' }));
    fireEvent.click(screen.getByTitle(/Pular descanso/i));
    expect(screen.queryByText('Descanso ativo')).not.toBeInTheDocument();

    // Update cardio duration, intensity, and mark completed
    const cardioDuration = screen.getByDisplayValue('15');
    fireEvent.change(cardioDuration, { target: { value: '25' } });
    const cardioSelect = screen.getByDisplayValue('Moderado');
    fireEvent.change(cardioSelect, { target: { value: 'intenso' } });
    const allButtons = screen.getAllByRole('button');
    // Click cardio check button (the button right after intensity select)
    const cardioSection = screen.getByText('Esteira').closest('div')!.parentElement!;
    fireEvent.click(cardioSection.querySelector('button')!);

    // Collapse & expand exercise card via card header row
    const counter = screen.getByText('1/3');
    fireEvent.click(counter);
    fireEvent.click(counter);

    // Finish workout with bodyweight & notes
    fireEvent.click(screen.getByRole('button', { name: /Finalizar treino/i }));
    const finishInputs = document.querySelectorAll('.modal-content input.agon-input');
    fireEvent.change(finishInputs[0], { target: { value: '81,2' } });
    fireEvent.change(finishInputs[1], { target: { value: 'Ótimo treino!' } });
    fireEvent.click(screen.getByRole('button', { name: /Salvar treino no histórico/i }));

    expect(onFinish).toHaveBeenCalledTimes(1);
    const saved = onFinish.mock.calls[0][0];
    expect(saved.totalVolumeKg).toBe(560);
    expect(saved.userBodyweightKg).toBe(81.2);
    expect(saved.notes).toBe('Ótimo treino!');
    expect(saved.cardios[0].durationMinutes).toBe(25);
    expect(saved.cardios[0].intensity).toBe('intenso');
    expect(saved.cardios[0].completed).toBe(true);
    expect(allButtons.length).toBeGreaterThan(0);
  });

  it('detects and celebrates a new Personal Record (PR) during workout and in finish summary', () => {
    localStorage.clear();
    AgonStorageService.initializeDefaults();
    AgonStorageService.saveWorkoutSession({
      id: 'prev_session_pr',
      userId: 'u1',
      routineId: 'r1',
      routineDayId: 'day_1',
      dayName: 'Peito & Tríceps',
      date: '2026-12-18',
      startTime: '2026-12-18T10:00:00.000Z',
      endTime: '2026-12-18T10:45:00.000Z',
      durationSeconds: 2700,
      totalVolumeKg: 600,
      exercises: [
        {
          exerciseId: 'supino-reto-barra',
          exerciseName: 'Supino Reto com Barra',
          primaryMuscles: ['chest'],
          sets: [{ setNumber: 1, reps: 10, weightKg: 60, completed: true }],
        },
      ],
      cardios: [],
    });

    const multiExerciseDay: RoutineDay = {
      ...sampleDay,
      exercises: [
        ...sampleDay.exercises,
        {
          exerciseId: 'triceps-corda',
          targetSets: 2,
          targetReps: 12,
          targetWeightKg: 25,
          restSeconds: 60,
        },
      ],
    };

    render(
      <ActiveWorkoutView
        routineDay={multiExerciseDay}
        routineName="ABC"
        onFinish={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    // Beat previous 60kg x 10 PR on Exercise 1 Set 1 (70kg x 10) -> Set 1 gets PR badge
    const weightInputs = screen.getAllByLabelText(/Carga da série/i);
    fireEvent.change(weightInputs[0], { target: { value: '70' } });
    const checkButtons = screen.getAllByLabelText(/Marcar série .* como concluída/i);
    fireEvent.click(checkButtons[0]);

    expect(document.querySelectorAll('[data-pr-row="true"]')).toHaveLength(1);
    expect(screen.getByText('Novo PR!')).toBeInTheDocument();

    // Add a 3rd set on Exercise 1 via Bottom Sheet so completing Set 2 doesn't auto-collapse, then beat Set 1 on Set 2 (80kg x 10)
    fireEvent.click(screen.getAllByRole('button', { name: /Adicionar série$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Série de exercício/i }));
    const updatedWeightInputs = screen.getAllByLabelText(/Carga da série/i);
    fireEvent.change(updatedWeightInputs[1], { target: { value: '80' } });
    const updatedCheckButtons = screen.getAllByLabelText(/Marcar série .* como concluída/i);
    fireEvent.click(updatedCheckButtons[1]);

    // Exercise 1 still has ONLY ONE PR row (the highest: 80kg x 10 -> 106.7)
    expect(document.querySelectorAll('[data-pr-row="true"]')).toHaveLength(1);
    expect(document.querySelectorAll('[data-pr-row="true"]')[0].textContent).toContain('106.7');

    // Now complete Set 1 on Exercise 2 (brand-new exercise with no prior history) -> ALSO gets its own PR badge!
    fireEvent.click(updatedCheckButtons[3]);
    expect(document.querySelectorAll('[data-pr-row="true"]')).toHaveLength(2);

    // Finish modal displays BOTH exercises in Personal Records celebration card
    fireEvent.click(screen.getByRole('button', { name: /Finalizar treino/i }));
    expect(screen.getByText(/Recordes pessoais \(2\)/i)).toBeInTheDocument();
  });

  it('clears weight and reps to empty string without leaving a confusing leading zero', () => {
    render(
      <ActiveWorkoutView
        routineDay={sampleDay}
        routineName="ABC"
        onFinish={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    const weightInput = screen.getAllByLabelText(/Carga da série/i)[0] as HTMLInputElement;
    const repsInput = screen.getAllByLabelText(/Repetições da série/i)[0] as HTMLInputElement;

    fireEvent.focus(weightInput);
    fireEvent.change(weightInput, { target: { value: '' } });
    expect(weightInput.value).toBe('');
    expect(weightInput.placeholder).toBe('0');

    fireEvent.change(weightInput, { target: { value: '80' } });
    expect(weightInput.value).toBe('80');

    fireEvent.focus(repsInput);
    fireEvent.change(repsInput, { target: { value: '' } });
    expect(repsInput.value).toBe('');

    fireEvent.change(repsInput, { target: { value: '12' } });
    expect(repsInput.value).toBe('12');
  });

  it('adds, swaps, and removes exercises mid-workout and prompts to update the routine on finish', () => {
    AgonStorageService.saveRoutine({
      id: 'routine-abc',
      name: 'ABC',
      isActive: true,
      createdAt: '2026-12-01T00:00:00Z',
      days: [sampleDay],
    });
    AgonStorageService.setActiveRoutine('routine-abc');

    render(
      <ActiveWorkoutView
        routineDay={sampleDay}
        routineName="ABC"
        onFinish={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    // 1. Add exercise from full-width button above the cards
    fireEvent.click(screen.getByRole('button', { name: /^Adicionar exercício$/i }));
    const searchInput = screen.getByPlaceholderText('Buscar exercício...');
    fireEvent.change(searchInput, { target: { value: 'Rosca Direta' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Rosca Direta/i })[0]);
    expect(screen.getAllByText(/Rosca Direta/i).length).toBeGreaterThanOrEqual(1);

    // 2. Open minimalist card menu on first exercise -> swap exercise
    const optionsButtons = screen.getAllByRole('button', { name: /Opções de/i });
    fireEvent.click(optionsButtons[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Trocar exercício' }));
    fireEvent.change(screen.getByPlaceholderText('Buscar exercício...'), {
      target: { value: 'Crucifixo' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: /Crucifixo/i })[0]);
    expect(screen.getAllByText(/Crucifixo/i).length).toBeGreaterThanOrEqual(1);

    // 3. Open card menu on second exercise -> delete exercise
    const updatedOptions = screen.getAllByRole('button', { name: /Opções de/i });
    fireEvent.click(updatedOptions[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Excluir exercício' }));
    expect(screen.queryByText(/Rosca Direta/i)).not.toBeInTheDocument();

    // 4. Finish workout -> Update Routine prompt appears -> confirm update
    fireEvent.click(screen.getByRole('button', { name: /Finalizar treino/i }));
    expect(screen.getByText('Atualizar rotina?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sim, atualizar rotina' }));

    // Opens finish summary modal and updated the saved active routine
    expect(screen.getByText('Treino concluído')).toBeInTheDocument();
    const savedRoutine = AgonStorageService.getActiveRoutine();
    expect(savedRoutine?.days[0].exercises[0].exerciseId).not.toBe('supino-reto-barra');
  });

  it('opens per-exercise Rest Bottom Sheet and Add Set Type Bottom Sheet (warmup, failure, dropset)', () => {
    render(
      <ActiveWorkoutView
        routineDay={sampleDay}
        routineName="ABC"
        onFinish={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    // 1. Open Rest Bottom Sheet from pill and pick 2min
    fireEvent.click(screen.getByRole('button', { name: /Descanso:/i }));
    expect(screen.getByRole('dialog', { name: 'Tempo de descanso' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '2min' }));
    expect(screen.getByRole('button', { name: /Descanso: 2min/i })).toBeInTheDocument();

    // Fine-tune with -15s and +15s
    fireEvent.click(screen.getByRole('button', { name: /Descanso: 2min/i }));
    const stepBtns = screen.getAllByRole('button', { name: '15s' });
    fireEvent.click(stepBtns[0]);
    fireEvent.click(stepBtns[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));

    // 2. Open Add Set Bottom Sheet -> add failure (F), dropset (D), and warmup (A)
    fireEvent.click(screen.getByRole('button', { name: /Adicionar série$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Série até a falha/i }));
    expect(screen.getByRole('button', { name: 'F' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Adicionar série$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Drop-set/i }));
    expect(screen.getByRole('button', { name: 'D' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Adicionar série$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Série de aquecimento/i }));
    expect(screen.getByRole('button', { name: 'A' })).toBeInTheDocument();
  });

  it('saves exercise notes via Bottom Sheet and opens the barbell Plate Calculator', () => {
    render(
      <ActiveWorkoutView
        routineDay={sampleDay}
        routineName="ABC"
        onFinish={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    // 1. Open Note Bottom Sheet and save a note
    fireEvent.click(screen.getByRole('button', { name: /^Nota$/i }));
    expect(screen.getByRole('dialog', { name: 'Nota do exercício' })).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/banco no furo 4/i), {
      target: { value: 'Banco no furo 4' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar nota' }));
    expect(screen.getByText('Banco no furo 4')).toBeInTheDocument();

    // 2. Open Plate Calculator from card menu and change target weight & bar weight
    fireEvent.click(screen.getAllByRole('button', { name: /Opções de/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Calculadora de anilhas' }));
    expect(screen.getByRole('dialog', { name: 'Calculadora de anilhas' })).toBeInTheDocument();

    const targetInput = screen.getByLabelText('Carga total (kg)');
    fireEvent.change(targetInput, { target: { value: '80' } });
    expect(screen.getByText(/Por lado: 25kg \+ 5kg/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '15kg' }));
    expect(screen.getByText(/Total montado: 80 kg/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog', { name: 'Calculadora de anilhas' })).not.toBeInTheDocument();
  });
});
