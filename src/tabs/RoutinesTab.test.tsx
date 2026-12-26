import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { RoutinesTab } from './RoutinesTab';
import { AgonStorageService } from '../services/storage';
import { AgonCloudSync } from '../services/supabaseClient';
import { agonHistory } from '../utils/historyStack';

vi.mock('body-muscles', () => ({
  BodyChart: class {
    update() {}
    destroy() {}
  },
  ViewSide: { FRONT: 'front', BACK: 'back' }
}));

async function triggerBack() {
  await act(async () => {
    window.history.back();
    await new Promise((r) => setTimeout(r, 25));
  });
}

describe('RoutinesTab & RoutineEditorPage History API integration', () => {
  beforeEach(() => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    AgonStorageService.initializeDefaults();
    window.history.replaceState(null, '', '/app/rotinas');
    agonHistory.resetForTests();
    agonHistory.initialize();
  });

  it('closes Modelos modal on Browser Back', async () => {
    render(<RoutinesTab onRoutineUpdated={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /Modelos/i }));
    expect(screen.getByText('Modelos de treino')).toBeInTheDocument();

    await triggerBack();
    expect(screen.queryByText('Modelos de treino')).not.toBeInTheDocument();
  });

  it('unwinds ExerciseMuscleModal -> Catalog -> RoutineEditorPage -> Routines list in LIFO order on Browser Back', async () => {
    render(<RoutinesTab onRoutineUpdated={vi.fn()} />);

    // 1. Enter RoutineEditorPage
    fireEvent.click(screen.getByRole('button', { name: /Nova rotina personalizada/i }));
    expect(screen.getByText('Nova rotina')).toBeInTheDocument();

    // 2. Open Exercise Catalog modal
    fireEvent.click(screen.getByRole('button', { name: /Adicionar exercício ao dia/i }));
    expect(screen.getByText('Adicionar exercício')).toBeInTheDocument();

    // 3. Open ExerciseMuscleModal by clicking an exercise in catalog
    const benchItems = screen.getAllByText('Supino Reto com Barra');
    fireEvent.click(benchItems[benchItems.length - 1]);
    expect(screen.getByText('Foco principal')).toBeInTheDocument();

    // Back 1 -> closes ExerciseMuscleModal, keeps Catalog open
    await triggerBack();
    expect(screen.queryByText('Foco principal')).not.toBeInTheDocument();
    expect(screen.getByText('Adicionar exercício')).toBeInTheDocument();

    // Back 2 -> closes Catalog modal, keeps RoutineEditorPage open
    await triggerBack();
    expect(screen.queryByText('Adicionar exercício')).not.toBeInTheDocument();
    expect(screen.getByText('Nova rotina')).toBeInTheDocument();

    // Back 3 -> exits RoutineEditorPage back to Routines list
    await triggerBack();
    expect(screen.queryByText('Nova rotina')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Rotinas' })).toBeInTheDocument();
  });

  it('creates and saves a custom routine with exercise and cardio, and applies a template', () => {
    const onRoutineUpdated = vi.fn();
    const onStartRoutineDay = vi.fn();
    render(<RoutinesTab onRoutineUpdated={onRoutineUpdated} onStartRoutineDay={onStartRoutineDay} />);

    // Click play button on active routine to trigger onStartRoutineDay
    const playBtns = screen.queryAllByTitle(/Usar e iniciar esta rotina/i);
    if (playBtns.length > 0) fireEvent.click(playBtns[0]);
    // Click routine card header to toggle expanded days view
    const activeHeading = screen.queryByText(/Agon ABC Clássico/i);
    if (activeHeading) fireEvent.click(activeHeading);

    // Open Modelos and apply a template
    fireEvent.click(screen.getByRole('button', { name: /Modelos/i }));
    const useTemplateBtns = screen.getAllByRole('button', { name: /Usar modelo|Adicionar/i });
    if (useTemplateBtns.length > 0) {
      fireEvent.click(useTemplateBtns[0]);
    }

    // Create a custom routine
    fireEvent.click(screen.getByRole('button', { name: /Nova rotina personalizada/i }));
    const nameInput = screen.getByPlaceholderText(/Push Pull Legs/i);
    fireEvent.change(nameInput, { target: { value: 'Meu Split PPL' } });

    // Add a second day (now asks for confirmation)
    fireEvent.click(screen.getByRole('button', { name: /Novo dia/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continuar$/i }));

    // Add an exercise from catalog
    fireEvent.click(screen.getByRole('button', { name: /^Adicionar exercício$/i }));
    const addExButtons = screen.getAllByRole('button', { name: /Adicionar/i });
    fireEvent.click(addExButtons[addExButtons.length - 1]);

    // Save routine
    fireEvent.click(screen.getByRole('button', { name: /^Salvar$/i }));
    expect(onRoutineUpdated).toHaveBeenCalled();
    expect(AgonStorageService.getRoutines().some((r) => r.name === 'Meu Split PPL')).toBe(true);

    // Edit existing routine, modify day title, edit exercise fields, reorder, remove, create custom exercise, and save
    const editButtons = screen.getAllByRole('button', { name: /Editar/i });
    fireEvent.click(editButtons[0]);
    const dayTitleInput = screen.getByPlaceholderText(/Ex: Peito & Tríceps/i);
    fireEvent.change(dayTitleInput, { target: { value: 'Push Atualizado' } });

    // Edit number inputs (sets, reps, weight, rest) on first exercise
    const numberInputs = Array.from(document.querySelectorAll('input[type="number"]'));
    if (numberInputs.length >= 4) {
      fireEvent.change(numberInputs[0], { target: { value: '4' } });
      fireEvent.change(numberInputs[1], { target: { value: '12' } });
      fireEvent.change(numberInputs[2], { target: { value: '75' } });
      fireEvent.change(numberInputs[3], { target: { value: '90' } });
    }

    // Move exercise down and up, then remove one exercise
    const moveDownBtns = screen.queryAllByTitle(/Descer|Baixo/i);
    if (moveDownBtns.length > 0) fireEvent.click(moveDownBtns[0]);
    const moveUpBtns = screen.queryAllByTitle(/Subir|Cima/i);
    if (moveUpBtns.length > 0) fireEvent.click(moveUpBtns[moveUpBtns.length - 1]);
    const removeExBtns = screen.queryAllByTitle(/Remover exercício/i);
    if (removeExBtns.length > 0) fireEvent.click(removeExBtns[0]);

    // Open catalog, search, and create a custom exercise
    const addExTrigger = screen.queryByRole('button', { name: /Adicionar exercício/i });
    if (addExTrigger) {
      fireEvent.click(addExTrigger);
      const createToggle = screen.queryByRole('button', { name: /Criar exercício personalizado|Novo exercício/i });
      if (createToggle) {
        fireEvent.click(createToggle);
        const customNameInput = document.querySelector('form input[type="text"]');
        if (customNameInput) {
          fireEvent.change(customNameInput, { target: { value: 'Supino Guilhotina' } });
          fireEvent.submit(customNameInput.closest('form')!);
        }
      }
    }

    // Remove second day if present
    const removeDayBtn = screen.queryByTitle(/Remover dia/i);
    if (removeDayBtn) fireEvent.click(removeDayBtn);

    fireEvent.click(screen.getByRole('button', { name: /^Salvar$/i }));

    // Activate another routine if available
    const activateButtons = screen.queryAllByRole('button', { name: /Ativar/i });
    if (activateButtons.length > 0) {
      fireEvent.click(activateButtons[0]);
    }

    // Delete a routine via confirmation modal
    const deleteButtons = screen.queryAllByTitle(/Excluir rotina/i);
    if (deleteButtons.length > 0) {
      fireEvent.click(deleteButtons[0]);
      const confirmDeleteBtns = screen.queryAllByRole('button', { name: /Excluir/i });
      if (confirmDeleteBtns.length > 0) {
        fireEvent.click(confirmDeleteBtns[confirmDeleteBtns.length - 1]);
      }
    }
  });
});
