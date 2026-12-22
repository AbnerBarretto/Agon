import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockAddListener = vi.fn();
const mockExitApp = vi.fn();
const mockIsNativePlatform = vi.fn();
const mockStatusBarSetStyle = vi.fn();
const mockStatusBarSetBg = vi.fn();
const mockSplashHide = vi.fn();
const mockHapticsImpact = vi.fn();
const mockHapticsNotif = vi.fn();
const mockNotifCheck = vi.fn();
const mockNotifRequest = vi.fn();
const mockNotifCancel = vi.fn();
const mockNotifSchedule = vi.fn();

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => mockIsNativePlatform()
  }
}));

vi.mock('@capacitor/app', () => ({
  App: {
    addListener: (...args: unknown[]) => mockAddListener(...args),
    exitApp: () => mockExitApp()
  }
}));

vi.mock('@capacitor/status-bar', () => ({
  StatusBar: {
    setStyle: (...args: unknown[]) => mockStatusBarSetStyle(...args),
    setBackgroundColor: (...args: unknown[]) => mockStatusBarSetBg(...args)
  },
  Style: { Dark: 'DARK', Light: 'LIGHT' }
}));

vi.mock('@capacitor/splash-screen', () => ({
  SplashScreen: { hide: () => mockSplashHide() }
}));

vi.mock('@capacitor/haptics', () => ({
  Haptics: {
    impact: (...args: unknown[]) => mockHapticsImpact(...args),
    notification: (...args: unknown[]) => mockHapticsNotif(...args)
  },
  ImpactStyle: { Light: 'LIGHT', Medium: 'MEDIUM' },
  NotificationType: { Success: 'SUCCESS' }
}));

vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: () => mockNotifCheck(),
    requestPermissions: () => mockNotifRequest(),
    cancel: (...args: unknown[]) => mockNotifCancel(...args),
    schedule: (...args: unknown[]) => mockNotifSchedule(...args)
  }
}));

import {
  registerAndroidBackHandler,
  exportTextFile,
  isStandalonePwa,
  syncNativeStatusBar,
  hideNativeSplash,
  triggerNativeHaptic,
  scheduleRestEndNotification,
  cancelRestEndNotification,
  checkNotificationPermission,
  requestNotificationPermission,
  scheduleStreakReminders,
  cancelStreakReminders,
  sendTestNotification
} from './nativeBridge';

describe('registerAndroidBackHandler (Capacitor Android Back Button)', () => {
  beforeEach(() => {
    mockAddListener.mockReset();
    mockExitApp.mockReset();
    mockIsNativePlatform.mockReset();
  });

  it('is a no-op when not running on a native Capacitor platform', async () => {
    mockIsNativePlatform.mockReturnValue(false);
    const cleanup = await registerAndroidBackHandler(() => false);
    expect(mockAddListener).not.toHaveBeenCalled();
    cleanup();
  });

  it('passes canGoBack to handler, delegates unhandled back or exits app at root', async () => {
    mockIsNativePlatform.mockReturnValue(true);
    const removeMock = vi.fn();
    const holder: { cb?: (event: { canGoBack: boolean }) => void } = {};

    mockAddListener.mockImplementation((_event: string, cb: (e: { canGoBack: boolean }) => void) => {
      holder.cb = cb;
      return Promise.resolve({ remove: removeMock });
    });

    const historyBackSpy = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    const onBack = vi.fn<(info: { canGoBack: boolean }) => boolean>();

    const cleanup = await registerAndroidBackHandler(onBack);
    expect(mockAddListener).toHaveBeenCalledWith('backButton', expect.any(Function));

    // 1. Handled by Agon history stack -> does not double-call history.back or exitApp
    onBack.mockReturnValueOnce(true);
    holder.cb?.({ canGoBack: true });
    expect(onBack).toHaveBeenCalledWith({ canGoBack: true });
    expect(historyBackSpy).not.toHaveBeenCalled();
    expect(mockExitApp).not.toHaveBeenCalled();

    // 2. Unhandled + canGoBack=true -> calls window.history.back()
    onBack.mockReturnValueOnce(false);
    holder.cb?.({ canGoBack: true });
    expect(historyBackSpy).toHaveBeenCalledTimes(1);
    expect(mockExitApp).not.toHaveBeenCalled();

    // 3. Unhandled + canGoBack=false -> exits app
    onBack.mockReturnValueOnce(false);
    holder.cb?.({ canGoBack: false });
    expect(mockExitApp).toHaveBeenCalledTimes(1);

    cleanup();
    expect(removeMock).toHaveBeenCalledTimes(1);
  });
});

describe('exportTextFile (PWA & Native Android APK/AAB)', () => {
  beforeEach(() => {
    mockIsNativePlatform.mockReset();
  });

  it('uses native Android FileProvider share bridge when running in Capacitor APK/AAB', () => {
    mockIsNativePlatform.mockReturnValue(true);
    const shareFileMock = vi.fn().mockReturnValue(true);
    const win = window as unknown as {
      AgonNativeExport?: { shareFile?: (f: string, c: string, m: string) => boolean };
    };
    win.AgonNativeExport = { shareFile: shareFileMock };

    const ok = exportTextFile('hevy.csv', 'title,reps\nPush,10', 'text/csv;charset=utf-8;');
    expect(ok).toBe(true);
    expect(shareFileMock).toHaveBeenCalledWith('hevy.csv', 'title,reps\nPush,10', 'text/csv');

    delete win.AgonNativeExport;
  });

  it('falls back to Blob download anchor in PWA / web browsers', () => {
    mockIsNativePlatform.mockReturnValue(false);
    const createObjectUrlSpy = vi.fn(() => 'blob:pwa-csv');
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectUrlSpy, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const ok = exportTextFile('agon.csv', 'data,treino\n2026-12-20,Peito', 'text/csv');
    expect(ok).toBe(true);
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });
});

describe('nativeBridge Capacitor plugins & PWA helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('detects standalone PWA mode and handles web vibrate fallback', async () => {
    mockIsNativePlatform.mockReturnValue(false);
    Object.defineProperty(window, 'matchMedia', {
      value: vi.fn().mockReturnValue({ matches: true }),
      configurable: true,
    });
    expect(isStandalonePwa()).toBe(true);

    const vibrateSpy = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrateSpy, configurable: true });
    await triggerNativeHaptic('success');
    await triggerNativeHaptic('light');
    expect(vibrateSpy).toHaveBeenCalledWith([35, 45, 35]);
    expect(vibrateSpy).toHaveBeenCalledWith(18);
  });

  it('invokes StatusBar, SplashScreen, Haptics, and LocalNotifications on native platform', async () => {
    mockIsNativePlatform.mockReturnValue(true);

    await syncNativeStatusBar('dark');
    await syncNativeStatusBar('light');
    expect(mockStatusBarSetStyle).toHaveBeenCalledTimes(2);
    expect(mockStatusBarSetBg).toHaveBeenCalledWith({ color: '#09090B' });
    expect(mockStatusBarSetBg).toHaveBeenCalledWith({ color: '#FFFFFF' });

    await hideNativeSplash();
    expect(mockSplashHide).toHaveBeenCalledTimes(1);

    await triggerNativeHaptic('light');
    await triggerNativeHaptic('medium');
    await triggerNativeHaptic('success');
    expect(mockHapticsImpact).toHaveBeenCalledTimes(2);
    expect(mockHapticsNotif).toHaveBeenCalledTimes(1);

    // Permission granted after request
    mockNotifCheck.mockResolvedValueOnce({ display: 'prompt' });
    mockNotifRequest.mockResolvedValueOnce({ display: 'granted' });
    await scheduleRestEndNotification(60, 'Bench Press');
    expect(mockNotifSchedule).toHaveBeenCalledTimes(1);

    // Permission denied -> does not schedule
    mockNotifCheck.mockResolvedValueOnce({ display: 'denied' });
    mockNotifRequest.mockResolvedValueOnce({ display: 'denied' });
    await scheduleRestEndNotification(60);
    expect(mockNotifSchedule).toHaveBeenCalledTimes(1);

    await cancelRestEndNotification();
    expect(mockNotifCancel).toHaveBeenCalled();
  });

  it('schedules, cancels, and tests streak notifications on native platform', async () => {
    mockIsNativePlatform.mockReturnValue(true);

    mockNotifCheck.mockResolvedValueOnce({ display: 'granted' });
    expect(await checkNotificationPermission()).toBe('granted');

    mockNotifCheck.mockResolvedValueOnce({ display: 'prompt' });
    mockNotifRequest.mockResolvedValueOnce({ display: 'granted' });
    expect(await requestNotificationPermission()).toBe('granted');

    mockNotifCheck.mockResolvedValueOnce({ display: 'granted' });
    const ok = await scheduleStreakReminders([
      {
        id: 4201,
        tier: 'gentle',
        title: 'Bora treinar?',
        body: 'Sua sequência está ativa!',
        scheduleAt: new Date(Date.now() + 3600_000)
      }
    ]);
    expect(ok).toBe(true);
    expect(mockNotifCancel).toHaveBeenCalled();
    expect(mockNotifSchedule).toHaveBeenCalledTimes(1);

    mockNotifCheck.mockResolvedValueOnce({ display: 'granted' });
    expect(await sendTestNotification('Teste', 'Corpo')).toBe('sent');

    await cancelStreakReminders();
    expect(mockNotifCancel).toHaveBeenCalled();
  });

  it('handles Web Notification API permissions and test notifications on web/PWA', async () => {
    mockIsNativePlatform.mockReturnValue(false);
    const originalNotification = window.Notification;

    const notifCtor = vi.fn();
    const requestPermission = vi.fn().mockResolvedValue('granted');
    Object.defineProperty(window, 'Notification', {
      value: Object.assign(notifCtor, { permission: 'default', requestPermission }),
      configurable: true
    });

    expect(await checkNotificationPermission()).toBe('prompt');
    expect(await requestNotificationPermission()).toBe('granted');
    expect(await sendTestNotification('Web title', 'Web body')).toBe('sent');
    expect(notifCtor).toHaveBeenCalledTimes(1);

    Object.defineProperty(window, 'Notification', {
      value: Object.assign(vi.fn(), { permission: 'denied', requestPermission: vi.fn().mockResolvedValue('denied') }),
      configurable: true
    });
    expect(await checkNotificationPermission()).toBe('denied');
    expect(await sendTestNotification('Web title', 'Web body')).toBe('denied');

    Object.defineProperty(window, 'Notification', {
      value: originalNotification,
      configurable: true
    });
  });
});
