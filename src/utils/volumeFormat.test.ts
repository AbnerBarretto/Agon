import { describe, it, expect } from 'vitest';
import { formatChartBarVolume, formatVolumeDisplay } from './volumeFormat';

const fmt = (n: number) => n.toLocaleString('pt-BR');

describe('volumeFormat', () => {
  it('formats normal volumes below 100k with full localized digits', () => {
    expect(formatVolumeDisplay(0, fmt)).toBe('0 kg');
    expect(formatVolumeDisplay(-50, fmt)).toBe('0 kg');
    expect(formatVolumeDisplay(12500, fmt)).toBe('12.500 kg');
    expect(formatVolumeDisplay(12500, fmt, { includeUnit: false })).toBe('12.500');
    expect(formatVolumeDisplay(99999, fmt)).toBe('99.999 kg');
  });

  it('uses compact k / M / B notation with accurate boundary rollovers', () => {
    expect(formatVolumeDisplay(100_000, fmt)).toBe('100k kg');
    expect(formatVolumeDisplay(125_400, fmt)).toBe('125k kg');
    expect(formatVolumeDisplay(999_499, fmt)).toBe('999k kg');
    expect(formatVolumeDisplay(999_500, fmt)).toBe('1M kg');
    expect(formatVolumeDisplay(1_500_000, fmt)).toBe('1.5M kg');
    expect(formatVolumeDisplay(2_000_000, fmt)).toBe('2M kg');
    expect(formatVolumeDisplay(999_500_000, fmt)).toBe('1B kg');
    expect(formatVolumeDisplay(2_500_000_000, fmt)).toBe('2.5B kg');
    expect(formatVolumeDisplay(1_500_000, fmt, { includeUnit: false })).toBe('1.5M');
  });

  it('truncates astronomical numbers to leading 4 digits + "..." and handles non-finite values', () => {
    const huge = Number('209123912939123920');
    expect(formatVolumeDisplay(huge, fmt)).toBe('2091... kg');
    expect(formatVolumeDisplay(huge, fmt, { includeUnit: false })).toBe('2091...');
    expect(formatVolumeDisplay(Number.POSITIVE_INFINITY, fmt)).toBe('...');
    expect(formatVolumeDisplay(Number.NaN, fmt)).toBe('...');
  });

  it('formats chart bar labels compactly across all scales without rollover glitches', () => {
    const huge = Number('209123912939123920');
    expect(formatChartBarVolume(0)).toBe('');
    expect(formatChartBarVolume(850)).toBe('850');
    expect(formatChartBarVolume(12400)).toBe('12.4t');
    expect(formatChartBarVolume(999_500)).toBe('1M');
    expect(formatChartBarVolume(1_500_000)).toBe('1.5M');
    expect(formatChartBarVolume(999_500_000)).toBe('1B');
    expect(formatChartBarVolume(2_500_000_000)).toBe('2.5B');
    expect(formatChartBarVolume(huge)).toBe('2091...');
    expect(formatChartBarVolume(Number.NaN)).toBe('...');
  });
});
