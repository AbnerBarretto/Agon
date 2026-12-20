import { Capacitor } from '@capacitor/core';

const REST_TIMER_NOTIFICATION_ID = 4102;

type HapticKind = 'light' | 'medium' | 'success';

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaMatch =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return mediaMatch || iosStandalone;
}

export async function syncNativeStatusBar(theme: 'light' | 'dark'): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light });
    await StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#09090B' : '#FFFFFF' });
  } catch {
    // Ignore when plugin is unavailable in web/test environments
  }
}

export async function hideNativeSplash(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide();
  } catch {
    // Ignore when plugin is unavailable
  }
}

export async function triggerNativeHaptic(kind: HapticKind = 'light'): Promise<void> {
  if (!isNativePlatform()) {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(kind === 'success' ? [35, 45, 35] : 18);
    }
    return;
  }

  try {
    const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
    if (kind === 'success') {
      await Haptics.notification({ type: NotificationType.Success });
    } else if (kind === 'medium') {
      await Haptics.impact({ style: ImpactStyle.Medium });
    } else {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
  } catch {
    // Ignore when plugin is unavailable
  }
}

export async function scheduleRestEndNotification(
  durationSeconds: number,
  exerciseName?: string
): Promise<void> {
  if (!isNativePlatform() || durationSeconds <= 0) return;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      const requested = await LocalNotifications.requestPermissions();
      if (requested.display !== 'granted') return;
    }

    await LocalNotifications.cancel({ notifications: [{ id: REST_TIMER_NOTIFICATION_ID }] });
    await LocalNotifications.schedule({
      notifications: [
        {
          id: REST_TIMER_NOTIFICATION_ID,
          title: 'Descanso finalizado',
          body: exerciseName
            ? `Hora da próxima série de ${exerciseName}.`
            : 'Hora de voltar para a próxima série!',
          schedule: { at: new Date(Date.now() + durationSeconds * 1000) }
        }
      ]
    });
  } catch {
    // Ignore when plugin is unavailable
  }
}

export async function cancelRestEndNotification(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.cancel({ notifications: [{ id: REST_TIMER_NOTIFICATION_ID }] });
  } catch {
    // Ignore when plugin is unavailable
  }
}

export async function registerAndroidBackHandler(
  onBack: (info: { canGoBack: boolean }) => boolean
): Promise<() => void> {
  if (!isNativePlatform()) return () => {};
  try {
    const { App } = await import('@capacitor/app');
    const listener = await App.addListener('backButton', ({ canGoBack }) => {
      const handled = onBack({ canGoBack });
      if (!handled) {
        if (canGoBack) {
          window.history.back();
        } else {
          void App.exitApp();
        }
      }
    });
    return () => {
      void listener.remove();
    };
  } catch {
    return () => {};
  }
}

export function exportTextFile(filename: string, content: string, mimeType: string): boolean {
  if (typeof window === 'undefined') return false;

  const win = window as unknown as {
    AgonNativeExport?: {
      shareFile?: (filename: string, content: string, mimeType: string) => boolean;
    };
  };

  if (isNativePlatform() && typeof win.AgonNativeExport?.shareFile === 'function') {
    const cleanMime = mimeType.split(';')[0].trim() || 'text/csv';
    if (win.AgonNativeExport.shareFile(filename, content, cleanMime)) {
      return true;
    }
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
