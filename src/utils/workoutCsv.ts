import type {
  ExerciseDefinition,
  MuscleGroup,
  WorkoutExerciseLog,
  WorkoutSession,
  WorkoutSetRecord
} from '../types';

export type CsvFormat = 'hevy' | 'agon';

export interface ParsedCsvResult {
  format: CsvFormat | 'unknown';
  sessions: WorkoutSession[];
}

const HEVY_HEADERS = [
  'title',
  'start_time',
  'end_time',
  'description',
  'exercise_title',
  'superset_id',
  'exercise_notes',
  'set_index',
  'set_type',
  'weight_kg',
  'reps',
  'distance_km',
  'duration_seconds',
  'rpe'
];

const AGON_HEADERS = [
  'data',
  'inicio',
  'fim',
  'duracao_seg',
  'treino',
  'exercicio',
  'serie',
  'tipo_serie',
  'carga_kg',
  'repeticoes',
  'observacoes'
];

const ENGLISH_TO_PORTUGUESE_ALIASES: Array<[RegExp, string]> = [
  [/bench press \(barbell\)|barbell bench press/i, 'supino reto com barra'],
  [/incline bench press \(dumbbell\)|incline dumbbell press/i, 'supino inclinado com halteres'],
  [/squat \(barbell\)|barbell squat/i, 'agachamento livre'],
  [/deadlift \(barbell\)|barbell deadlift/i, 'levantamento terra'],
  [/leg press/i, 'leg press 45'],
  [/lat pulldown/i, 'puxada frontal'],
  [/pull up|pull-up/i, 'barra fixa'],
  [/overhead press \(barbell\)|shoulder press \(barbell\)/i, 'desenvolvimento militar'],
  [/lateral raise/i, 'elevação lateral'],
  [/bicep curl \(barbell\)|barbell curl/i, 'rosca direta com barra'],
  [/triceps pushdown|tricep pushdown/i, 'tríceps na polia'],
  [/romanian deadlift/i, 'stiff com barra']
];

const MONTH_MAP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1, fev: 1,
  mar: 2, march: 2,
  apr: 3, april: 3, abr: 3,
  may: 4, mai: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7, ago: 7,
  sep: 8, sept: 8, september: 8, set: 8,
  oct: 9, october: 9, out: 9,
  nov: 10, november: 10,
  dec: 11, december: 11, dez: 11
};

function escapeCsvCell(value: string | number | undefined | null, delimiter = ','): string {
  if (value === undefined || value === null) return '';
  const str = String(value);
  if (str.includes(delimiter) || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function detectDelimiter(headerLine: string): ',' | ';' {
  let commas = 0;
  let semicolons = 0;
  let inQuotes = false;

  for (let i = 0; i < headerLine.length; i += 1) {
    const ch = headerLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ',') commas += 1;
      if (ch === ';') semicolons += 1;
    }
  }

  return semicolons > commas ? ';' : ',';
}

function parseCsvRows(rawText: string): string[][] {
  const clean = rawText.replace(/^\uFEFF/, '').trim();
  if (!clean) return [];

  const firstNewline = clean.search(/\r?\n/);
  const firstLine = firstNewline >= 0 ? clean.slice(0, firstNewline) : clean;
  const delimiter = detectDelimiter(firstLine);

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

function parseFlexibleDate(rawValue?: string, fallbackDateKey?: string): Date {
  const raw = (rawValue || '').trim();
  if (raw) {
    // Hevy format: "19 Dec 2026, 14:00" or "20 dez. 2026, 14:30"
    const hevyMatch = raw.match(
      /^(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/i
    );
    if (hevyMatch) {
      const day = parseInt(hevyMatch[1], 10);
      const monthIdx = MONTH_MAP[hevyMatch[2].toLowerCase()];
      const year = parseInt(hevyMatch[3], 10);
      const hour = hevyMatch[4] ? parseInt(hevyMatch[4], 10) : 12;
      const min = hevyMatch[5] ? parseInt(hevyMatch[5], 10) : 0;
      const sec = hevyMatch[6] ? parseInt(hevyMatch[6], 10) : 0;
      if (monthIdx !== undefined) {
        return new Date(Date.UTC(year, monthIdx, day, hour, min, sec));
      }
    }

    // Brazilian DD/MM/YYYY
    const brMatch = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (brMatch) {
      return new Date(
        Date.UTC(parseInt(brMatch[3], 10), parseInt(brMatch[2], 10) - 1, parseInt(brMatch[1], 10), 12, 0, 0)
      );
    }

    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  if (fallbackDateKey && /^\d{4}-\d{2}-\d{2}$/.test(fallbackDateKey)) {
    const d = new Date(`${fallbackDateKey}T12:00:00.000Z`);
    if (!Number.isNaN(d.getTime())) return d;
  }

  return new Date();
}

function toDateKeyUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function slugifyExercise(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'exercicio';
}

function resolveExerciseMatch(
  rawTitle: string,
  knownExercises: ExerciseDefinition[]
): { id: string; name: string; primaryMuscles: MuscleGroup[] } {
  const cleanTitle = rawTitle.trim() || 'Exercício';
  const normalized = cleanTitle.toLowerCase();

  const exact = knownExercises.find((e) => e.name.toLowerCase() === normalized);
  if (exact) {
    return { id: exact.id, name: exact.name, primaryMuscles: exact.primaryMuscles };
  }

  for (const [pattern, ptName] of ENGLISH_TO_PORTUGUESE_ALIASES) {
    if (pattern.test(cleanTitle)) {
      const aliased = knownExercises.find((e) => e.name.toLowerCase().includes(ptName));
      if (aliased) {
        return { id: aliased.id, name: aliased.name, primaryMuscles: aliased.primaryMuscles };
      }
    }
  }

  const partial = knownExercises.find(
    (e) => normalized.includes(e.name.toLowerCase()) || e.name.toLowerCase().includes(normalized)
  );
  if (partial) {
    return { id: partial.id, name: partial.name, primaryMuscles: partial.primaryMuscles };
  }

  return {
    id: `import_${slugifyExercise(cleanTitle)}`,
    name: cleanTitle,
    primaryMuscles: ['chest']
  };
}

function parseNumber(raw?: string): number {
  if (!raw) return 0;
  const cleaned = raw.trim().replace(',', '.');
  const val = parseFloat(cleaned);
  return Number.isFinite(val) ? val : 0;
}

export function exportSessionsToHevyCsv(sessions: WorkoutSession[]): string {
  const rows: string[] = [HEVY_HEADERS.join(',')];

  for (const session of sessions) {
    const startTime = session.startTime || `${session.date}T12:00:00.000Z`;
    const endTime = session.endTime || `${session.date}T12:45:00.000Z`;

    for (const ex of session.exercises) {
      ex.sets.forEach((set, idx) => {
        const setType = set.isWarmup ? 'warmup' : 'normal';
        rows.push(
          [
            escapeCsvCell(session.dayName),
            escapeCsvCell(startTime),
            escapeCsvCell(endTime),
            escapeCsvCell(session.notes || ''),
            escapeCsvCell(ex.exerciseName),
            '',
            '',
            String(idx),
            setType,
            String(set.weightKg),
            String(set.reps),
            '',
            '',
            ''
          ].join(',')
        );
      });
    }
  }

  return rows.join('\n');
}

export function exportSessionsToAgonCsv(sessions: WorkoutSession[]): string {
  const rows: string[] = [AGON_HEADERS.join(',')];

  for (const session of sessions) {
    for (const ex of session.exercises) {
      ex.sets.forEach((set, idx) => {
        rows.push(
          [
            escapeCsvCell(session.date),
            escapeCsvCell(session.startTime),
            escapeCsvCell(session.endTime),
            String(session.durationSeconds),
            escapeCsvCell(session.dayName),
            escapeCsvCell(ex.exerciseName),
            String(set.isWarmup ? idx + 1 : set.setNumber || idx + 1),
            set.isWarmup ? 'aquecimento' : 'normal',
            String(set.weightKg),
            String(set.reps),
            escapeCsvCell(session.notes || '')
          ].join(',')
        );
      });
    }
  }

  return `\uFEFF${rows.join('\n')}`;
}

export function parseCsvWorkoutSessions(
  rawText: string,
  userId: string,
  knownExercises: ExerciseDefinition[]
): ParsedCsvResult {
  const rows = parseCsvRows(rawText);
  if (rows.length === 0) {
    return { format: 'unknown', sessions: [] };
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => headers.indexOf(name);

  const isHevy = col('exercise_title') >= 0 && (col('title') >= 0 || col('start_time') >= 0);
  const isAgon = col('treino') >= 0 && col('exercicio') >= 0;

  if (!isHevy && !isAgon) {
    return { format: 'unknown', sessions: [] };
  }

  const format: CsvFormat = isHevy ? 'hevy' : 'agon';
  if (rows.length < 2) {
    return { format, sessions: [] };
  }

  interface SessionBucket {
    title: string;
    startDate: Date;
    endDate: Date;
    durationSeconds?: number;
    dateKey: string;
    notes: string;
    exercises: Map<string, WorkoutExerciseLog>;
  }

  const buckets = new Map<string, SessionBucket>();

  for (let r = 1; r < rows.length; r += 1) {
    const cells = rows[r];
    if (cells.every((c) => !c.trim())) continue;

    const get = (name: string) => {
      const idx = col(name);
      return idx >= 0 ? (cells[idx] ?? '').trim() : '';
    };

    const title = isHevy ? get('title') || 'Treino Hevy' : get('treino') || 'Treino Agon';
    const rawStart = isHevy ? get('start_time') : get('inicio');
    const rawEnd = isHevy ? get('end_time') : get('fim');
    const rawDate = isHevy ? '' : get('data');
    const notes = isHevy ? get('description') : get('observacoes');
    const exTitle = isHevy ? get('exercise_title') : get('exercicio');

    if (!exTitle) continue;

    const startDate = parseFlexibleDate(rawStart, rawDate);
    const endDate = rawEnd ? parseFlexibleDate(rawEnd, rawDate) : new Date(startDate.getTime() + 45 * 60000);
    const dateKey = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : toDateKeyUtc(startDate);
    const bucketKey = `${title}__${rawStart || dateKey}__${rawEnd}`;

    let bucket = buckets.get(bucketKey);
    if (!bucket) {
      const explicitDuration = !isHevy ? parseNumber(get('duracao_seg')) : 0;
      bucket = {
        title,
        startDate,
        endDate,
        durationSeconds: explicitDuration > 0 ? explicitDuration : undefined,
        dateKey,
        notes,
        exercises: new Map<string, WorkoutExerciseLog>()
      };
      buckets.set(bucketKey, bucket);
    }

    const matched = resolveExerciseMatch(exTitle, knownExercises);
    let exLog = bucket.exercises.get(matched.name);
    if (!exLog) {
      exLog = {
        exerciseId: matched.id,
        exerciseName: matched.name,
        primaryMuscles: matched.primaryMuscles,
        sets: []
      };
      bucket.exercises.set(matched.name, exLog);
    }

    const setTypeRaw = (isHevy ? get('set_type') : get('tipo_serie')).toLowerCase();
    const isWarmup = setTypeRaw === 'warmup' || setTypeRaw === 'aquecimento';

    let weightKg = isHevy ? parseNumber(get('weight_kg')) : parseNumber(get('carga_kg'));
    if (isHevy && weightKg === 0 && get('weight_lbs')) {
      weightKg = Math.round(parseNumber(get('weight_lbs')) * 0.453592 * 10) / 10;
    }

    const reps = Math.max(0, Math.round(parseNumber(isHevy ? get('reps') : get('repeticoes'))));
    const workingNumber = isWarmup
      ? 0
      : exLog.sets.filter((s) => !s.isWarmup).length + 1;

    const record: WorkoutSetRecord = {
      setNumber: workingNumber,
      reps,
      weightKg,
      completed: true,
      isWarmup
    };
    exLog.sets.push(record);
  }

  const sessions: WorkoutSession[] = [];
  let idx = 0;

  for (const bucket of buckets.values()) {
    idx += 1;
    const exercises = Array.from(bucket.exercises.values());
    if (exercises.length === 0) continue;

    const totalVolumeKg = exercises.reduce((total, ex) => {
      return (
        total +
        ex.sets
          .filter((s) => s.completed && !s.isWarmup)
          .reduce((sum, s) => sum + s.weightKg * s.reps, 0)
      );
    }, 0);

    const computedDuration = Math.max(
      60,
      Math.round((bucket.endDate.getTime() - bucket.startDate.getTime()) / 1000)
    );

    sessions.push({
      id: `import_${bucket.dateKey}_${idx}_${Date.now()}`,
      userId,
      routineId: 'imported_csv',
      routineDayId: `imported_${slugifyExercise(bucket.title)}`,
      routineName: format === 'hevy' ? 'Importado do Hevy' : 'Planilha Agon',
      dayName: bucket.title,
      date: bucket.dateKey,
      startTime: bucket.startDate.toISOString(),
      endTime: bucket.endDate.toISOString(),
      durationSeconds: bucket.durationSeconds ?? computedDuration,
      exercises,
      cardios: [],
      totalVolumeKg: Math.round(totalVolumeKg * 10) / 10,
      notes: bucket.notes || undefined
    });
  }

  return { format, sessions };
}
