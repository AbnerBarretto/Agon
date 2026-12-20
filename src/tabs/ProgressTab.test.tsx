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
});
