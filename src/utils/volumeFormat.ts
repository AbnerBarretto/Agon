export const MAX_REALISTIC_VOLUME_KG = 999_999;
export const MAX_REALISTIC_ALL_TIME_VOLUME_KG = 9_999_999;

/**
 * Formats a workout volume in kg for display.
 * Returns '...' when the value is unrealistically large or non-finite,
 * preventing nonsensical numbers from overflowing mobile metric cards.
 */
export function formatVolumeDisplay(
  volumeKg: number,
  formatNumber: (value: number) => string,
  options?: { maxKg?: number; includeUnit?: boolean }
): string {
  const maxKg = options?.maxKg ?? MAX_REALISTIC_VOLUME_KG;
  const includeUnit = options?.includeUnit ?? true;

  if (!Number.isFinite(volumeKg) || volumeKg > maxKg) {
    return '...';
  }

  const safeVolume = Math.max(0, Math.round(volumeKg));
  const formatted = formatNumber(safeVolume);
  return includeUnit ? `${formatted} kg` : formatted;
}

/**
 * Formats compact chart bar labels (e.g. 12.4t, 850) and falls back to '...'
 * for unrealistically large volumes so bars never overflow horizontally.
 */
export function formatChartBarVolume(
  volumeKg: number,
  maxKg: number = MAX_REALISTIC_VOLUME_KG
): string {
  if (!Number.isFinite(volumeKg) || volumeKg > maxKg) {
    return '...';
  }
  if (volumeKg >= 1000) {
    return `${(volumeKg / 1000).toFixed(1)}t`;
  }
  return volumeKg > 0 ? `${Math.round(volumeKg)}` : '';
}
