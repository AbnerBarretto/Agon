import { Capacitor } from '@capacitor/core';
import {
  STREAK_REMINDER_NOTIFICATION_IDS,
  type ScheduledReminderPlan
} from '../services/notificationEngine';

const REST_TIMER_NOTIFICATION_ID = 4102;
const TEST_NOTIFICATION_ID = 4299;

export type NotificationPermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported';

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

export async function checkNotificationPermission(): Promise<NotificationPermissionState> {
  if (isNativePlatform()) {
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'granted') return 'granted';
      if (perm.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'unsupported';
    }
  }

  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return 'prompt';
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (isNativePlatform()) {
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'granted') return 'granted';
      const requested = await LocalNotifications.requestPermissions();
      if (requested.display === 'granted') return 'granted';
      if (requested.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'unsupported';
    }
  }

  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  try {
    const result = await Notification.requestPermission();
    if (result === 'granted') return 'granted';
    if (result === 'denied') return 'denied';
    return 'prompt';
  } catch {
    return 'denied';
  }
}

export async function cancelStreakReminders(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.cancel({
      notifications: STREAK_REMINDER_NOTIFICATION_IDS.map((id) => ({ id }))
    });
  } catch {
    // Ignore when plugin is unavailable
  }
}

export async function scheduleStreakReminders(
  plan: ScheduledReminderPlan[],
  options: { requestPermissionIfNeeded?: boolean } = {}
): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.cancel({
      notifications: STREAK_REMINDER_NOTIFICATION_IDS.map((id) => ({ id }))
    });

    if (plan.length === 0) return true;

    const perm = await LocalNotifications.checkPermissions();
    let granted = perm.display === 'granted';
    if (!granted && options.requestPermissionIfNeeded) {
      const requested = await LocalNotifications.requestPermissions();
      granted = requested.display === 'granted';
    }
    if (!granted) return false;

    await LocalNotifications.schedule({
      notifications: plan.map((item) => ({
        id: item.id,
        title: item.title,
        body: item.body,
        schedule: { at: item.scheduleAt }
      }))
    });
    return true;
  } catch {
    return false;
  }
}

export async function sendTestNotification(
  title: string,
  body: string
): Promise<'sent' | 'denied' | 'unsupported'> {
  if (isNativePlatform()) {
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') {
        const requested = await LocalNotifications.requestPermissions();
        if (requested.display !== 'granted') return 'denied';
      }
      await LocalNotifications.cancel({ notifications: [{ id: TEST_NOTIFICATION_ID }] });
      await LocalNotifications.schedule({
        notifications: [
          {
            id: TEST_NOTIFICATION_ID,
            title,
            body,
            schedule: { at: new Date(Date.now() + 1500) }
          }
        ]
      });
      return 'sent';
    } catch {
      return 'unsupported';
    }
  }

  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default') {
    try {
      permission = await Notification.requestPermission();
    } catch {
      return 'denied';
    }
  }

  if (permission !== 'granted') return 'denied';

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/app-icon-192.png',
          badge: '/favicon-32.png',
          tag: 'agon-streak-test'
        });
        return 'sent';
      }
    }
    new Notification(title, { body, icon: '/app-icon-192.png' });
    return 'sent';
  } catch {
    return 'unsupported';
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
