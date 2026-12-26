export type BiologicalSex = 'male' | 'female';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'intense' | 'athlete';

export type SkinfoldProtocol = 'none' | 'pollock3' | 'pollock7';

export interface SkinfoldInputs {
  chest?: number;
  midaxillary?: number;
  triceps?: number;
  subscapular?: number;
  abdomen?: number;
  suprailiac?: number;
  thigh?: number;
}

export interface AssessmentInput {
  date: string; // YYYY-MM-DD
  sex: BiologicalSex;
  age: number;
  weightKg: number;
  heightCm: number;
  activityLevel: ActivityLevel;
  protocol: SkinfoldProtocol;
  skinfolds?: SkinfoldInputs;
  notes?: string;
}

export interface PhysicalAssessment extends AssessmentInput {
  id: string;
  bmi: number;
  bmrKcal: number;
  tdeeKcal: number;
  skinfoldSumMm?: number;
  bodyFatPct?: number;
  fatMassKg?: number;
  leanMassKg?: number;
}

export interface AssessmentDelta {
  weightKg: number;
  bodyFatPct?: number;
  leanMassKg?: number;
  bmrKcal: number;
}

export const ACTIVITY_LEVEL_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  intense: 1.725,
  athlete: 1.9
};

export const ACTIVITY_LEVEL_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'Sedentário (1.2x)',
  light: 'Leve — 1–3x/sem (1.375x)',
  moderate: 'Moderado — 3–5x/sem (1.55x)',
  intense: 'Intenso — 6–7x/sem (1.725x)',
  athlete: 'Atleta / 2x ao dia (1.9x)'
};

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Calculates Body Mass Index (kg/m²).
 */
export function calculateBMI(weightKg: number, heightCm: number): number {
  if (weightKg <= 0 || heightCm <= 0) return 0;
  const heightM = heightCm / 100;
  return round1(weightKg / (heightM * heightM));
}

/**
 * Calculates Basal Metabolic Rate (TMB) via Mifflin-St Jeor equation.
 */
export function calculateBMR(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: BiologicalSex
): number {
  if (weightKg <= 0 || heightCm <= 0 || age <= 0) return 0;
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(sex === 'male' ? base + 5 : base - 161);
}

/**
 * Calculates Total Daily Energy Expenditure (GET) from BMR and activity level.
 */
export function calculateTDEE(bmrKcal: number, activityLevel: ActivityLevel): number {
  if (bmrKcal <= 0) return 0;
  return Math.round(bmrKcal * ACTIVITY_LEVEL_FACTORS[activityLevel]);
}

/**
 * Calculates body fat percentage using Jackson & Pollock 3-site or 7-site
 * skinfold protocols + Siri equation. Returns null if required skinfolds are missing.
 */
export function calculatePollockBodyFat(
  sex: BiologicalSex,
  age: number,
  protocol: SkinfoldProtocol,
  skinfolds?: SkinfoldInputs
): { sumMm: number; bodyFatPct: number } | null {
  if (protocol === 'none' || !skinfolds || age <= 0) return null;

  let sumMm = 0;
  let density = 0;

  if (protocol === 'pollock3') {
    if (sex === 'male') {
      const { chest = 0, abdomen = 0, thigh = 0 } = skinfolds;
      if (chest <= 0 || abdomen <= 0 || thigh <= 0) return null;
      sumMm = chest + abdomen + thigh;
      density = 1.10938 - 0.0008267 * sumMm + 0.0000016 * sumMm * sumMm - 0.0002574 * age;
    } else {
      const { triceps = 0, suprailiac = 0, thigh = 0 } = skinfolds;
      if (triceps <= 0 || suprailiac <= 0 || thigh <= 0) return null;
      sumMm = triceps + suprailiac + thigh;
      density = 1.0994921 - 0.0009929 * sumMm + 0.0000023 * sumMm * sumMm - 0.0001392 * age;
    }
  } else {
    const {
      chest = 0,
      midaxillary = 0,
      triceps = 0,
      subscapular = 0,
      abdomen = 0,
      suprailiac = 0,
      thigh = 0
    } = skinfolds;
    if (
      chest <= 0 ||
      midaxillary <= 0 ||
      triceps <= 0 ||
      subscapular <= 0 ||
      abdomen <= 0 ||
      suprailiac <= 0 ||
      thigh <= 0
    ) {
      return null;
    }
    sumMm = chest + midaxillary + triceps + subscapular + abdomen + suprailiac + thigh;
    density =
      sex === 'male'
        ? 1.112 - 0.00043499 * sumMm + 0.00000055 * sumMm * sumMm - 0.00028826 * age
        : 1.097 - 0.00046971 * sumMm + 0.00000056 * sumMm * sumMm - 0.00012828 * age;
  }

  if (density <= 0) return null;
  const rawPct = 495 / density - 450;
  const clampedPct = Math.max(3, Math.min(60, rawPct));
  return {
    sumMm: round1(sumMm),
    bodyFatPct: round1(clampedPct)
  };
}

/**
 * Builds a complete PhysicalAssessment record with computed BMI, BMR, TDEE, and body composition.
 */
export function buildPhysicalAssessment(
  input: AssessmentInput,
  id: string
): PhysicalAssessment {
  const bmi = calculateBMI(input.weightKg, input.heightCm);
  const bmrKcal = calculateBMR(input.weightKg, input.heightCm, input.age, input.sex);
  const tdeeKcal = calculateTDEE(bmrKcal, input.activityLevel);
  const skinfoldResult = calculatePollockBodyFat(
    input.sex,
    input.age,
    input.protocol,
    input.skinfolds
  );

  if (!skinfoldResult) {
    return {
      ...input,
      id,
      bmi,
      bmrKcal,
      tdeeKcal
    };
  }

  const fatMassKg = round1(input.weightKg * (skinfoldResult.bodyFatPct / 100));
  const leanMassKg = round1(input.weightKg - fatMassKg);

  return {
    ...input,
    id,
    bmi,
    bmrKcal,
    tdeeKcal,
    skinfoldSumMm: skinfoldResult.sumMm,
    bodyFatPct: skinfoldResult.bodyFatPct,
    fatMassKg,
    leanMassKg
  };
}

/**
 * Computes metric deltas between the latest assessment and a previous baseline.
 */
export function computeAssessmentDelta(
  latest: PhysicalAssessment,
  previous?: PhysicalAssessment | null
): AssessmentDelta | null {
  if (!previous) return null;
  return {
    weightKg: round1(latest.weightKg - previous.weightKg),
    bodyFatPct:
      latest.bodyFatPct !== undefined && previous.bodyFatPct !== undefined
        ? round1(latest.bodyFatPct - previous.bodyFatPct)
        : undefined,
    leanMassKg:
      latest.leanMassKg !== undefined && previous.leanMassKg !== undefined
        ? round1(latest.leanMassKg - previous.leanMassKg)
        : undefined,
    bmrKcal: Math.round(latest.bmrKcal - previous.bmrKcal)
  };
}
