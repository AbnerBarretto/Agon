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
});
