import { describe, it, expect } from 'vitest';
import {
  formatChartBarVolume,
  formatVolumeDisplay,
  MAX_REALISTIC_ALL_TIME_VOLUME_KG,
  MAX_REALISTIC_VOLUME_KG
} from './volumeFormat';

const fmt = (n: number) => n.toLocaleString('pt-BR');

describe('volumeFormat', () => {
  it('formats normal volumes with and without unit', () => {
    expect(formatVolumeDisplay(0, fmt)).toBe('0 kg');
    expect(formatVolumeDisplay(-50, fmt)).toBe('0 kg');
    expect(formatVolumeDisplay(12500, fmt)).toBe('12.500 kg');
    expect(formatVolumeDisplay(12500, fmt, { includeUnit: false })).toBe('12.500');
    expect(formatVolumeDisplay(MAX_REALISTIC_VOLUME_KG, fmt)).toBe('999.999 kg');
  });

  it('returns "..." when volume is unrealistically large or non-finite', () => {
    expect(formatVolumeDisplay(MAX_REALISTIC_VOLUME_KG + 1, fmt)).toBe('...');
    expect(formatVolumeDisplay(99_999_999, fmt)).toBe('...');
    expect(formatVolumeDisplay(Number.POSITIVE_INFINITY, fmt)).toBe('...');
    expect(formatVolumeDisplay(Number.NaN, fmt)).toBe('...');
    expect(
      formatVolumeDisplay(MAX_REALISTIC_ALL_TIME_VOLUME_KG + 1, fmt, {
        maxKg: MAX_REALISTIC_ALL_TIME_VOLUME_KG,
        includeUnit: false
      })
    ).toBe('...');
  });

  it('formats chart bar labels compactly and returns "..." for absurd values', () => {
    expect(formatChartBarVolume(0)).toBe('');
    expect(formatChartBarVolume(850)).toBe('850');
    expect(formatChartBarVolume(12400)).toBe('12.4t');
    expect(formatChartBarVolume(MAX_REALISTIC_VOLUME_KG + 1)).toBe('...');
    expect(formatChartBarVolume(Number.NaN)).toBe('...');
  });
});
