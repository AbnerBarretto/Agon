import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SettingsPage } from './SettingsPage';
import { AgonStorageService } from '../services/storage';
import { AgonCloudSync } from '../services/supabaseClient';
import * as nativeBridge from '../utils/nativeBridge';

describe('SettingsPage — NotificationsView', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.spyOn(AgonCloudSync, 'isConfigured').mockReturnValue(false);
    AgonStorageService.initializeDefaults();
  });

  it('opens Notifications settings, updates time/days/toggles, and sends a test notification', async () => {
    vi.spyOn(nativeBridge, 'checkNotificationPermission').mockResolvedValue('granted');
    vi.spyOn(nativeBridge, 'requestNotificationPermission').mockResolvedValue('granted');
    const sendTestSpy = vi.spyOn(nativeBridge, 'sendTestNotification').mockResolvedValue('sent');

    const user = AgonStorageService.registerUser('Abner', 'abner@agon.app', '123456');
    const onShowInfoModal = vi.fn();

    render(
      <SettingsPage
        currentUser={user}
        theme="dark"
        onChangeTheme={vi.fn()}
        onClose={vi.fn()}
        onOpenExportModal={vi.fn()}
        onImportBackup={vi.fn()}
        onShowInfoModal={onShowInfoModal}
        onRequestDeleteAccount={vi.fn()}
        onLogout={vi.fn()}
      />
    );

    // Navigate into Notifications subview
    fireEvent.click(screen.getByRole('button', { name: /Notificações/i }));
    expect(screen.getByRole('dialog', { name: 'Notificações' })).toBeInTheDocument();

    // Change reminder time
    const timeInput = screen.getByLabelText('Horário preferido do aviso');
    fireEvent.change(timeInput, { target: { value: '19:30' } });
    expect(AgonStorageService.getNotificationPreferences().reminderHour).toBe(19);
    expect(AgonStorageService.getNotificationPreferences().reminderMinute).toBe(30);

    // Select inactivity days threshold (3 dias)
    fireEvent.click(screen.getByRole('button', { name: '3 dias' }));
    expect(AgonStorageService.getNotificationPreferences().inactivityDaysThreshold).toBe(3);

    // Toggle streak-risk alerts
    const riskSwitch = screen.getByRole('switch', { name: 'Alerta de sequência em risco' });
    fireEvent.click(riskSwitch);
    expect(AgonStorageService.getNotificationPreferences().streakRiskAlerts).toBe(false);

    // Trigger test notification (sent -> denied -> unsupported)
    fireEvent.click(screen.getByRole('button', { name: 'Testar notificação' }));
    await waitFor(() => {
      expect(sendTestSpy).toHaveBeenCalledTimes(1);
      expect(onShowInfoModal).toHaveBeenCalledWith('Notificação enviada!', expect.any(String));
    });

    sendTestSpy.mockResolvedValueOnce('denied');
    fireEvent.click(screen.getByRole('button', { name: 'Testar notificação' }));
    await waitFor(() => {
      expect(onShowInfoModal).toHaveBeenCalledWith('Permissão bloqueada', expect.any(String));
    });

    sendTestSpy.mockResolvedValueOnce('unsupported');
    fireEvent.click(screen.getByRole('button', { name: 'Testar notificação' }));
    await waitFor(() => {
      expect(onShowInfoModal).toHaveBeenCalledWith('Aviso indisponível neste navegador', expect.any(String));
    });

    // Toggle master switch OFF and back ON
    const mainSwitch = screen.getByRole('switch', { name: 'Lembretes de treino e sequência' });
    fireEvent.click(mainSwitch);
    expect(AgonStorageService.getNotificationPreferences().enabled).toBe(false);
    fireEvent.click(mainSwitch);
    expect(AgonStorageService.getNotificationPreferences().enabled).toBe(true);
  });
});
