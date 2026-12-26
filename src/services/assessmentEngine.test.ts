import { describe, it, expect } from 'vitest';
import {
  buildPhysicalAssessment,
  calculateBMI,
  calculateBMR,
  calculatePollockBodyFat,
  calculateTDEE,
  computeAssessmentDelta
} from './assessmentEngine';

describe('assessmentEngine', () => {
  it('calculates BMI, BMR (Mifflin-St Jeor), and TDEE accurately for male and female', () => {
    expect(calculateBMI(78, 178)).toBe(24.6);
    expect(calculateBMI(0, 178)).toBe(0);

    const maleBmr = calculateBMR(78, 178, 26, 'male');
    const femaleBmr = calculateBMR(62, 165, 28, 'female');
    expect(maleBmr).toBe(1768);
    expect(femaleBmr).toBe(1350);
    expect(calculateBMR(0, 170, 25, 'male')).toBe(0);

    expect(calculateTDEE(maleBmr, 'moderate')).toBe(Math.round(maleBmr * 1.55));
    expect(calculateTDEE(0, 'moderate')).toBe(0);
  });

  it('calculates Pollock 3-site and 7-site body fat for both sexes and handles missing inputs', () => {
    expect(calculatePollockBodyFat('male', 26, 'none')).toBeNull();
    expect(calculatePollockBodyFat('male', 26, 'pollock3', { chest: 10 })).toBeNull();
    expect(calculatePollockBodyFat('female', 28, 'pollock3', { triceps: 12 })).toBeNull();
    expect(calculatePollockBodyFat('male', 26, 'pollock7', { chest: 10 })).toBeNull();

    const male3 = calculatePollockBodyFat('male', 26, 'pollock3', {
      chest: 10,
      abdomen: 18,
      thigh: 14
    });
    expect(male3).not.toBeNull();
    expect(male3!.sumMm).toBe(42);
    expect(male3!.bodyFatPct).toBeGreaterThan(8);
    expect(male3!.bodyFatPct).toBeLessThan(20);

    const female3 = calculatePollockBodyFat('female', 28, 'pollock3', {
      triceps: 15,
      suprailiac: 14,
      thigh: 20
    });
    expect(female3).not.toBeNull();
    expect(female3!.sumMm).toBe(49);

    const male7 = calculatePollockBodyFat('male', 26, 'pollock7', {
      chest: 10,
      midaxillary: 11,
      triceps: 10,
      subscapular: 12,
      abdomen: 18,
      suprailiac: 13,
      thigh: 14
    });
    expect(male7).not.toBeNull();
    expect(male7!.sumMm).toBe(88);

    const female7 = calculatePollockBodyFat('female', 28, 'pollock7', {
      chest: 10,
      midaxillary: 11,
      triceps: 15,
      subscapular: 13,
      abdomen: 16,
      suprailiac: 14,
      thigh: 20
    });
    expect(female7).not.toBeNull();
    expect(female7!.sumMm).toBe(99);
  });

  it('builds complete assessments and computes deltas between assessments', () => {
    const first = buildPhysicalAssessment(
      {
        date: '2026-11-26',
        sex: 'male',
        age: 26,
        weightKg: 80,
        heightCm: 178,
        activityLevel: 'moderate',
        protocol: 'pollock3',
        skinfolds: { chest: 12, abdomen: 22, thigh: 16 }
      },
      'a1'
    );
    const second = buildPhysicalAssessment(
      {
        date: '2026-12-26',
        sex: 'male',
        age: 26,
        weightKg: 78.5,
        heightCm: 178,
        activityLevel: 'intense',
        protocol: 'pollock3',
        skinfolds: { chest: 10, abdomen: 17, thigh: 14 }
      },
      'a2'
    );
    const noSkinfolds = buildPhysicalAssessment(
      {
        date: '2026-12-26',
        sex: 'male',
        age: 26,
        weightKg: 78.5,
        heightCm: 178,
        activityLevel: 'moderate',
        protocol: 'none'
      },
      'a3'
    );

    expect(noSkinfolds.bodyFatPct).toBeUndefined();
    expect(first.fatMassKg).toBeGreaterThan(0);
    expect(first.leanMassKg).toBeGreaterThan(0);

    expect(computeAssessmentDelta(second, null)).toBeNull();
    const delta = computeAssessmentDelta(second, first)!;
    expect(delta.weightKg).toBe(-1.5);
    expect(delta.bodyFatPct!).toBeLessThan(0);
  });
});
