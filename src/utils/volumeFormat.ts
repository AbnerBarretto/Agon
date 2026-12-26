const COMPACT_THRESHOLD_KG = 100_000;
const MILLION = 1_000_000;
const BILLION = 1_000_000_000;
const TRILLION = 1_000_000_000_000;

// Rollover boundaries so Math.round never emits "1000k", "1000M", or "1000B"
const MILLION_ROLLOVER = 999_500;
const BILLION_ROLLOVER = 999_500_000;
const TRILLION_ROLLOVER = 999_500_000_000;

function formatCompactUnit(value: number, divisor: number, suffix: string): string {
  const scaled = value / divisor;
  const rounded =
    scaled >= 100
      ? Math.round(scaled).toString()
      : scaled.toFixed(1).replace(/\.0$/, '');
  return `${rounded}${suffix}`;
}

function truncateAstronomical(value: number): string {
  const digits = Math.trunc(value)
    .toLocaleString('fullwide', { useGrouping: false })
    .replace(/\D/g, '');
  return `${digits.slice(0, 4)}...`;
}

/**
 * Big-tech style volume formatter (Strava / Hevy / Stripe pattern):
 * - 0 .. 99,999 kg: full localized number (e.g. "12.500 kg")
 * - 100k .. 999k kg: compact k notation (e.g. "125k kg")
 * - 1M .. 999M kg: compact M notation (e.g. "1.5M kg")
 * - 1B .. 999B kg: compact B notation (e.g. "2.5B kg")
 * - >= 1T kg (astronomical/nonsensical input): leading 4 digits + "..." (e.g. "2091... kg")
 */
export function formatVolumeDisplay(
  volumeKg: number,
  formatNumber: (value: number) => string,
  options?: { includeUnit?: boolean }
): string {
  const includeUnit = options?.includeUnit ?? true;

  if (!Number.isFinite(volumeKg)) {
    return '...';
  }

  const safeVolume = Math.max(0, Math.round(volumeKg));
  let formatted: string;

  if (safeVolume >= TRILLION_ROLLOVER || safeVolume >= TRILLION) {
    formatted = truncateAstronomical(safeVolume);
  } else if (safeVolume >= BILLION_ROLLOVER) {
    formatted = formatCompactUnit(safeVolume, BILLION, 'B');
  } else if (safeVolume >= MILLION_ROLLOVER) {
    formatted = formatCompactUnit(safeVolume, MILLION, 'M');
  } else if (safeVolume >= COMPACT_THRESHOLD_KG) {
    formatted = formatCompactUnit(safeVolume, 1000, 'k');
  } else {
    formatted = formatNumber(safeVolume);
  }

  return includeUnit ? `${formatted} kg` : formatted;
}

/**
 * Formats compact chart bar labels (e.g. 850, 12.4t, 1.5M, 2.5B) and truncates
 * astronomical values to leading 4 digits + "..." so narrow bars never overflow.
 */
export function formatChartBarVolume(volumeKg: number): string {
  if (!Number.isFinite(volumeKg)) {
    return '...';
  }
  const safeVolume = Math.max(0, volumeKg);
  if (safeVolume >= TRILLION_ROLLOVER || safeVolume >= TRILLION) {
    return truncateAstronomical(safeVolume);
  }
  if (safeVolume >= BILLION_ROLLOVER) {
    return formatCompactUnit(safeVolume, BILLION, 'B');
  }
  if (safeVolume >= MILLION_ROLLOVER) {
    return formatCompactUnit(safeVolume, MILLION, 'M');
  }
  if (safeVolume >= 1000) {
    return `${(safeVolume / 1000).toFixed(1)}t`;
  }
  return safeVolume > 0 ? `${Math.round(safeVolume)}` : '';
}
