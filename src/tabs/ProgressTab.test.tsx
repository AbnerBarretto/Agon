import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { ProgressTab } from './ProgressTab';
import { AgonStorageService } from '../services/storage';
import { AgonCloudSync } from '../services/supabaseClient';
import { agonHistory } from '../utils/historyStack';
import { I18nProvider } from '../i18n';

describe('ProgressTab spreadsheet (CSV / Hevy) export & import', () => {
  beforeEach(() => {
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    AgonStorageService.initializeDefaults();
    window.history.replaceState(null, '', '/app/evolucao');
    agonHistory.resetForTests();
    agonHistory.initialize();
  });

  it('opens export options modal with Hevy CSV, Agon CSV, and JSON backup and closes on Back', async () => {
    const user = AgonStorageService.registerUser('Abner', 'abner@agon.app', '123456');

    render(
      <ProgressTab
        currentUser={user}
        onLogout={vi.fn()}
        onDataChanged={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Exportar dados/i }));

    expect(screen.getByText(/Escolha o formato de exportação/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Planilha Hevy \(\.csv\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Planilha Agon \(\.csv\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Backup completo \(\.json\)/i })).toBeInTheDocument();

    await act(async () => {
      window.history.back();
      await new Promise((r) => setTimeout(r, 25));
    });

    expect(screen.queryByText(/Escolha o formato de exportação/i)).not.toBeInTheDocument();
  });

  it('downloads Hevy CSV when selecting Planilha Hevy (.csv)', () => {
    const user = AgonStorageService.registerUser('Abner', 'abner@agon.app', '123456');

    const createObjectUrlSpy = vi.fn(() => 'blob:hevy-csv');
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectUrlSpy, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectUrlSpy, configurable: true });

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(
      <ProgressTab
        currentUser={user}
        onLogout={vi.fn()}
        onDataChanged={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Exportar dados/i }));
    fireEvent.click(screen.getByRole('button', { name: /Planilha Hevy \(\.csv\)/i }));

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Escolha o formato de exportação/i)).not.toBeInTheDocument();
  });

  it('imports a Hevy CSV spreadsheet and updates workout sessions', async () => {
    const user = AgonStorageService.registerUser('Abner', 'abner@agon.app', '123456');
    const onDataChanged = vi.fn();

    render(
      <ProgressTab
        currentUser={user}
        onLogout={vi.fn()}
        onDataChanged={onDataChanged}
      />
    );

    const hevyCsv = [
      'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe',
      '"Hevy Pull Day","19 Dec 2026, 18:00","19 Dec 2026, 18:50","","Pull Up",,,0,normal,15,10,,,'
    ].join('\n');

    const fileInput = screen.getByLabelText(/Importar dados/i) as HTMLInputElement;
    expect(fileInput.accept).toContain('.csv');

    const file = new File([hevyCsv], 'hevy_workouts.csv', { type: 'text/csv' });
    Object.defineProperty(file, 'text', {
      value: () => Promise.resolve(hevyCsv)
    });

    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText('Dados importados')).toBeInTheDocument();
    });

    expect(onDataChanged).toHaveBeenCalled();
    expect(AgonStorageService.getWorkoutSessions().some((s) => s.dayName === 'Hevy Pull Day')).toBe(true);
  });

  it('switches language via dropdown menu between Português (BR) and English (US) in Preferences', async () => {
    const user = AgonStorageService.registerUser('Abner', 'abner@agon.app', '123456');

    render(
      <I18nProvider>
        <ProgressTab
          currentUser={user}
          onLogout={vi.fn()}
          onDataChanged={vi.fn()}
        />
      </I18nProvider>
    );

    expect(screen.getByRole('heading', { name: 'Evolução' })).toBeInTheDocument();

    // Open dropdown by clicking the active language name
    const langTrigger = screen.getByRole('button', { name: /Idioma: Português \(BR\)/i });
    fireEvent.click(langTrigger);

    // Dropbar shows language options
    const enOption = screen.getByRole('menuitemradio', { name: /English \(US\)/i });
    expect(enOption).toBeInTheDocument();

    fireEvent.click(enOption);

    expect(screen.getByRole('heading', { name: 'Progress' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export data' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitemradio')).not.toBeInTheDocument();
    expect(AgonStorageService.getLanguage()).toBe('en-US');
  });

  it('switches volume chart periods, expands workout history, and exports Agon CSV & JSON backups', () => {
    const user = AgonStorageService.registerUser('Abner', 'hist@agon.app', '123456');
    AgonStorageService.saveWorkoutSession({
      id: 'sess_prog_1',
      userId: user.id,
      routineId: 'r1',
      routineDayId: 'd1',
      dayName: 'Push Heavy',
      date: '2026-12-20',
      startTime: '2026-12-20T10:00:00.000Z',
      endTime: '2026-12-20T10:50:00.000Z',
      durationSeconds: 3000,
      totalVolumeKg: 2400,
      exercises: [
        {
          exerciseId: 'supino-reto-barra',
          exerciseName: 'Supino Reto com Barra',
          primaryMuscles: ['chest'],
          sets: [{ setNumber: 1, reps: 10, weightKg: 80, completed: true }],
        },
      ],
      cardios: [],
    });

    Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(() => 'blob:x'), configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(
      <I18nProvider>
        <ProgressTab currentUser={user} onLogout={vi.fn()} onDataChanged={vi.fn()} />
      </I18nProvider>
    );

    // Switch chart periods
    fireEvent.click(screen.getByRole('button', { name: 'Semanas' }));
    fireEvent.click(screen.getByRole('button', { name: 'Meses' }));
    fireEvent.click(screen.getByRole('button', { name: '7 dias' }));

    // Expand session in history
    fireEvent.click(screen.getByText('Push Heavy'));
    expect(screen.getByText(/Supino Reto com Barra/i)).toBeInTheDocument();

    // Export Agon CSV, JSON backup, and close export modal via X button
    fireEvent.click(screen.getByRole('button', { name: /Exportar dados/i }));
    fireEvent.click(screen.getByRole('button', { name: /Planilha Agon \(\.csv\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Exportar dados/i }));
    fireEvent.click(screen.getByRole('button', { name: /Backup completo \(\.json\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Exportar dados/i }));
    fireEvent.click(screen.getByLabelText(/Fechar opções de exportação/i));

    expect(clickSpy).toHaveBeenCalledTimes(2);

    // Trigger on-demand exercise translation & delete account confirmation flow
    const translateBtn = screen.queryByRole('button', { name: /Traduzir exercícios/i });
    if (translateBtn) fireEvent.click(translateBtn);

    const deleteAccountBtn = screen.queryByRole('button', { name: /Excluir conta/i });
    if (deleteAccountBtn) {
      fireEvent.click(deleteAccountBtn);
      const confirmBtns = screen.queryAllByRole('button', { name: /Excluir/i });
      if (confirmBtns.length > 0) fireEvent.click(confirmBtns[confirmBtns.length - 1]);
    }
  });

  it('shows the on-fire Grok weight mascot in ProgressTab only when streak is active and up to date', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-23T12:00:00'));

    const user = AgonStorageService.registerUser('Abner', 'abner@agon.app', '123456');
    const onFireUser = {
      ...user,
      currentStreakDays: 5,
      lastWorkoutDate: '2026-12-23'
    };
    AgonStorageService.setCurrentUser(onFireUser);

    render(
      <ProgressTab
        currentUser={onFireUser}
        onLogout={vi.fn()}
        onDataChanged={vi.fn()}
      />
    );

    expect(screen.getByTestId('progress-mascot-on-fire')).toBeInTheDocument();

    // Switches to integrated Corpo (MuscleMapTab) sub-tab and back to Evolução
    fireEvent.click(screen.getByRole('tab', { name: 'Corpo' }));
    expect(screen.getByRole('heading', { name: 'Corpo' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Evolução' }));
    expect(screen.getByText(/Volume movimentado/i)).toBeInTheDocument();

    vi.useRealTimers();
  });
});
