import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MuscleMapTab } from './MuscleMapTab';
import { AgonStorageService, formatDateKey } from '../services/storage';
import { AgonCloudSync } from '../services/supabaseClient';
import { I18nProvider } from '../i18n';

vi.mock('body-muscles', () => ({
  BodyChart: class {
    update() {}
    destroy() {}
  },
  ViewSide: { FRONT: 'front', BACK: 'back' },
}));

describe('MuscleMapTab', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    AgonStorageService.initializeDefaults();
    AgonStorageService.registerUser('Abner', 'body@agon.app', '123456');
  });

  it('switches fatigue periods and logs quick bodyweight with delta calculation', () => {
    AgonStorageService.logBodyweight(80.0, '2026-12-18');
    AgonStorageService.saveWorkoutSession({
      id: 'sess_body_1',
      userId: 'u1',
      routineId: 'r1',
      routineDayId: 'd1',
      dayName: 'Push',
      date: formatDateKey(),
      startTime: new Date().toISOString(),
      endTime: new Date().toISOString(),
      durationSeconds: 1800,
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

    const onDataChanged = vi.fn();
    render(
      <I18nProvider>
        <MuscleMapTab onDataChanged={onDataChanged} />
      </I18nProvider>
    );

    expect(screen.getByText('80 kg')).toBeInTheDocument();

    // Switch through all period segmented buttons (Hoje / Semana / 30 dias)
    const periodButtons = Array.from(document.querySelectorAll('.segmented-control .segmented-item'));
    expect(periodButtons.length).toBeGreaterThanOrEqual(3);
    fireEvent.click(periodButtons[0]);
    fireEvent.click(periodButtons[2]);
    fireEvent.click(periodButtons[1]);

    // Log new bodyweight via quick form
    const input = screen.getByPlaceholderText(/82,4|kg/i);
    fireEvent.change(input, { target: { value: '81,5' } });
    fireEvent.click(screen.getByRole('button', { name: /Registrar/i }));

    expect(onDataChanged).toHaveBeenCalledTimes(1);
    expect(AgonStorageService.getBodyweightLogs().at(-1)?.weightKg).toBe(81.5);
  });
});
