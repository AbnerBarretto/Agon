import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockAddListener = vi.fn();
const mockExitApp = vi.fn();
const mockIsNativePlatform = vi.fn();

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

import { registerAndroidBackHandler, exportTextFile } from './nativeBridge';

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
