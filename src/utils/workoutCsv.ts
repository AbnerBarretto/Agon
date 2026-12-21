import type {
  ExerciseDefinition,
  MuscleGroup,
  Routine,
  RoutineDay,
  RoutineExerciseConfig,
  RoutineSetTarget,
  WorkoutExerciseLog,
  WorkoutSession,
  WorkoutSetRecord,
  WorkoutSetType
} from '../types';

export type CsvFormat = 'hevy' | 'agon';

export interface ParsedCsvResult {
  format: CsvFormat | 'unknown';
  sessions: WorkoutSession[];
  discoveredExercises: ExerciseDefinition[];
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
  [/incline bench press \(barbell\)|incline barbell press/i, 'supino inclinado com barra'],
  [/incline bench press \(dumbbell\)|incline dumbbell press/i, 'supino inclinado com halteres'],
  [/bench press \(dumbbell\)|dumbbell bench press/i, 'supino reto com halteres'],
  [/bench press \(barbell\)|barbell bench press/i, 'supino reto com barra'],
  [/chest fly|pec deck|butterfly/i, 'crucifixo'],
  [/squat \(barbell\)|barbell squat/i, 'agachamento livre'],
  [/romanian deadlift|stiff/i, 'stiff com barra'],
  [/deadlift \(barbell\)|barbell deadlift/i, 'levantamento terra'],
  [/leg press/i, 'leg press 45'],
  [/leg extension/i, 'cadeira extensora'],
  [/leg curl|hamstring curl/i, 'mesa flexora'],
  [/calf raise/i, 'panturrilha'],
  [/lat pulldown/i, 'puxada frontal'],
  [/pull up|pull-up|chin up/i, 'barra fixa'],
  [/seated cable row|seated row|cable row/i, 'remada baixa'],
  [/bent over row|barbell row/i, 'remada curvada'],
  [/overhead press \(barbell\)|shoulder press \(barbell\)/i, 'desenvolvimento militar'],
  [/shoulder press \(dumbbell\)|dumbbell shoulder press/i, 'desenvolvimento com halteres'],
  [/lateral raise/i, 'elevação lateral'],
  [/bicep curl \(barbell\)|barbell curl/i, 'rosca direta com barra'],
  [/bicep curl \(dumbbell\)|dumbbell curl/i, 'rosca direta com halteres'],
  [/hammer curl/i, 'rosca martelo'],
  [/triceps pushdown|tricep pushdown|rope pushdown/i, 'tríceps na polia'],
  [/skullcrusher|tricep extension/i, 'tríceps testa'],
  [/hip thrust/i, 'elevação pélvica'],
  [/plank/i, 'prancha'],
  // Spanish aliases (Hevy exported on a Spanish-language phone)
  [/press inclinado.*mancuerna|press de banca inclinado.*mancuerna/i, 'supino inclinado com halteres'],
  [/press declinado.*barra|press de banca declinado/i, 'supino declinado com barra'],
  [/press de banca.*mancuerna|press plano.*mancuerna/i, 'supino reto com halteres'],
  [/press de banca|press plano.*barra/i, 'supino reto com barra'],
  [/cruces? en polea|cruce de polea/i, 'crossover'],
  [/aperturas?.*mancuerna|apertura plana/i, 'crucifixo reto'],
  [/peck deck|contractora|mariposa/i, 'peck deck'],
  [/flexiones? de brazo|flexiones/i, 'flexão de braço'],
  [/jal[oó]n al pecho|jal[oó]n frontal/i, 'puxada alta frontal'],
  [/remo con barra|remo inclinado.*barra/i, 'remada curvada com barra'],
  [/remo sentado|remo en polea|remo bajo/i, 'remada baixa'],
  [/remo unilateral|remo con mancuerna/i, 'remada unilateral'],
  [/dominadas?/i, 'barra fixa'],
  [/peso muerto rumano/i, 'stiff com barra'],
  [/peso muerto/i, 'levantamento terra'],
  [/encogimientos?/i, 'encolhimento'],
  [/press militar.*barra/i, 'desenvolvimento militar'],
  [/press de hombros.*mancuerna|press hombro.*mancuerna/i, 'desenvolvimento com halteres'],
  [/elevaci[oó]n lateral.*polea|elevaciones? laterales?.*polea/i, 'elevação lateral na polia'],
  [/elevaci[oó]n lateral|elevaciones? laterales?/i, 'elevação lateral com halteres'],
  [/elevaci[oó]n frontal|elevaciones? frontales?/i, 'elevação frontal'],
  [/p[aá]jaros?|aperturas? inversas?|deltoides posterior/i, 'crucifixo inverso'],
  [/curl.*martillo/i, 'rosca martelo'],
  [/curl.*predicador|curl.*scott/i, 'rosca scott'],
  [/curl.*alterno|curl.*mancuerna/i, 'rosca alternada'],
  [/curl.*b[ií]ceps|curl con barra/i, 'rosca direta'],
  [/extensi[oó]n de tr[ií]ceps.*cuerda|tr[ií]ceps en polea.*cuerda/i, 'tríceps na polia com corda'],
  [/extensi[oó]n de tr[ií]ceps.*polea|tr[ií]ceps en polea/i, 'tríceps na polia barra reta'],
  [/press franc[eé]s/i, 'tríceps testa'],
  [/fondos? en paralelas?/i, 'paralelas'],
  [/sentadilla/i, 'agachamento livre'],
  [/prensa de piernas|prensa 45/i, 'leg press 45'],
  [/extensi[oó]n de cu[aá]driceps|extensi[oó]n de piernas/i, 'cadeira extensora'],
  [/curl femoral sentado/i, 'cadeira flexora'],
  [/curl femoral tumbado|curl femoral/i, 'mesa flexora'],
  [/zancadas?|estocadas?/i, 'afundo'],
  [/abductores?|abducci[oó]n de cadera/i, 'cadeira abdutora'],
  [/gemelos? sentado/i, 'gêmeos sentado'],
  [/gemelos? de pie|elevaci[oó]n de gemelos?|gemelos/i, 'panturrilha em pé'],
  [/rueda abdominal/i, 'abdominal com roda'],
  [/plancha isom[eé]trica|plancha/i, 'prancha isométrica'],
  [/abdominales? crunch|crunch/i, 'abdominal crunch']
];

const MONTH_MAP: Record<string, number> = {
  jan: 0, january: 0, ene: 0, enero: 0,
  feb: 1, february: 1, fev: 1, febrero: 1,
  mar: 2, march: 2, marzo: 2,
  apr: 3, april: 3, abr: 3, abril: 3,
  may: 4, mai: 4, mayo: 4,
  jun: 5, june: 5, junio: 5,
  jul: 6, july: 6, julio: 6,
  aug: 7, august: 7, ago: 7, agosto: 7,
  sep: 8, sept: 8, september: 8, set: 8, septiembre: 8,
  oct: 9, october: 9, out: 9, octubre: 9,
  nov: 10, november: 10, noviembre: 10,
  dec: 11, december: 11, dez: 11, dic: 11, diciembre: 11
};

function escapeCsvCell(value: string | number | undefined | null, delimiter = ','): string {
  if (value === undefined || value === null) return '';
  let str = String(value);
  // Prevent CSV formula injection (Excel / Google Sheets) on non-numeric strings
  if (/^[=+\-@\t\r]/.test(str) && !/^-?\d+(\.\d+)?$/.test(str)) {
    str = `'${str}`;
  }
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

export function slugifyExercise(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'exercicio';
}

export function inferMuscleGroups(exerciseTitle: string): {
  primaryMuscles: MuscleGroup[];
  category: ExerciseDefinition['category'];
} {
  const t = exerciseTitle.toLowerCase();

  if (/lateral raise|elevacao lateral|elevação lateral|elevaci[oó]n lateral|elevaciones? laterales?/.test(t)) {
    return { primaryMuscles: ['side_delts'], category: 'ombros' };
  }
  if (/rear delt|face pull|crucifixo inverso|posterior de ombro|p[aá]jaro|posterior de hombro/.test(t)) {
    return { primaryMuscles: ['rear_delts'], category: 'ombros' };
  }
  if (/shoulder|delt|overhead press|military|desenvolvimento|arnold press|hombro|press militar/.test(t)) {
    return { primaryMuscles: ['front_delts', 'side_delts'], category: 'ombros' };
  }
  if (/tricep|pushdown|skullcrusher|kickback|tríceps|triceps|testa|francesa|francês|franc[eé]s/.test(t)) {
    return { primaryMuscles: ['triceps'], category: 'bracos' };
  }
  if (/bicep|curl|rosca|b[ií]ceps/.test(t)) {
    return { primaryMuscles: ['biceps'], category: 'bracos' };
  }
  if (/forearm|wrist|antebraco|antebraço|antebrazo|mu[nñ]eca/.test(t)) {
    return { primaryMuscles: ['forearms'], category: 'bracos' };
  }
  if (/calf|calves|panturrilha|gastrocnemio|gemelo/.test(t)) {
    return { primaryMuscles: ['calves'], category: 'pernas' };
  }
  if (/glute|hip thrust|elevacao pelvica|elevação pélvica|abductor|abdutora|gl[uú]teo/.test(t)) {
    return { primaryMuscles: ['glutes'], category: 'pernas' };
  }
  if (/deadlift|hamstring|leg curl|rdl|stiff|flexora|posterior de coxa|good morning|peso muerto|femoral|isquio/.test(t)) {
    return { primaryMuscles: ['hamstrings', 'lower_back'], category: 'pernas' };
  }
  if (/squat|leg press|lunge|leg extension|agachamento|extensora|bulgaro|búlgaro|hack|adutora|sentadilla|prensa|cu[aá]driceps|zancada/.test(t)) {
    return { primaryMuscles: ['quads'], category: 'pernas' };
  }
  if (/shrug|encolhimento|encogimiento|trap/.test(t)) {
    return { primaryMuscles: ['traps'], category: 'costas' };
  }
  if (/row|pulldown|pull.?up|chin.?up|lat\b|puxada|remada|barra fixa|dorsal|serrote|remo|jal[oó]n|dominada|espalda/.test(t)) {
    return { primaryMuscles: ['lats'], category: 'costas' };
  }
  if (/hyperextension|back extension|lombar|lower back|lumbar/.test(t)) {
    return { primaryMuscles: ['lower_back'], category: 'costas' };
  }
  if (/oblique|oblíquo|oblicuo|russian twist/.test(t)) {
    return { primaryMuscles: ['obliques'], category: 'core' };
  }
  if (/\bab\b|abs|crunch|plank|sit.?up|leg raise|prancha|abdominal|abdômen|plancha|abdomen/.test(t)) {
    return { primaryMuscles: ['abs'], category: 'core' };
  }
  if (/bench|chest|pec|fly|push.?up|dip|supino|crucifixo|peito|crossover|paralela|pecho|apertura|press de banca|fondos/.test(t)) {
    return { primaryMuscles: ['chest'], category: 'peito' };
  }

  return { primaryMuscles: ['chest'], category: 'peito' };
}

export function resolveExerciseMatch(
  rawTitle: string,
  knownExercises: ExerciseDefinition[]
): { id: string; name: string; primaryMuscles: MuscleGroup[]; isNew: boolean; category: ExerciseDefinition['category'] } {
  const cleanTitle = rawTitle.trim() || 'Exercício';
  const normalized = cleanTitle.toLowerCase();

  const exact = knownExercises.find((e) => e.name.toLowerCase() === normalized);
  if (exact) {
    return {
      id: exact.id,
      name: exact.name,
      primaryMuscles: exact.primaryMuscles,
      isNew: false,
      category: exact.category
    };
  }

  for (const [pattern, ptName] of ENGLISH_TO_PORTUGUESE_ALIASES) {
    if (pattern.test(cleanTitle)) {
      const aliased = knownExercises.find((e) => e.name.toLowerCase().includes(ptName));
      if (aliased) {
        return {
          id: aliased.id,
          name: aliased.name,
          primaryMuscles: aliased.primaryMuscles,
          isNew: false,
          category: aliased.category
        };
      }
    }
  }

  const partial = knownExercises.find(
    (e) => normalized.includes(e.name.toLowerCase()) || e.name.toLowerCase().includes(normalized)
  );
  if (partial) {
    return {
      id: partial.id,
      name: partial.name,
      primaryMuscles: partial.primaryMuscles,
      isNew: false,
      category: partial.category
    };
  }

  const inferred = inferMuscleGroups(cleanTitle);
  return {
    id: `import_${slugifyExercise(cleanTitle)}`,
    name: cleanTitle,
    primaryMuscles: inferred.primaryMuscles,
    isNew: true,
    category: inferred.category
  };
}

function normalizeSetType(rawType: string): WorkoutSetType {
  const val = rawType.trim().toLowerCase();
  if (val === 'warmup' || val === 'aquecimento' || val === 'calentamiento') return 'warmup';
  if (val === 'failure' || val === 'falha' || val === 'fallo') return 'failure';
  if (val === 'dropset' || val === 'drop' || val === 'drop-set' || val.includes('descendente')) return 'dropset';
  return 'normal';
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
        const setType: WorkoutSetType = set.setType || (set.isWarmup ? 'warmup' : 'normal');
        rows.push(
          [
            escapeCsvCell(session.dayName),
            escapeCsvCell(startTime),
            escapeCsvCell(endTime),
            escapeCsvCell(session.notes || ''),
            escapeCsvCell(ex.exerciseName),
            escapeCsvCell(ex.supersetId || ''),
            escapeCsvCell(ex.notes || ''),
            String(idx),
            setType,
            String(set.weightKg),
            String(set.reps),
            set.distanceKm !== undefined ? String(set.distanceKm) : '',
            set.durationSeconds !== undefined ? String(set.durationSeconds) : '',
            set.rpe !== undefined ? String(set.rpe) : ''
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
        const tipoSerie =
          set.setType === 'warmup' || set.isWarmup
            ? 'aquecimento'
            : set.setType === 'failure'
              ? 'falha'
              : set.setType === 'dropset'
                ? 'dropset'
                : 'normal';
        rows.push(
          [
            escapeCsvCell(session.date),
            escapeCsvCell(session.startTime),
            escapeCsvCell(session.endTime),
            String(session.durationSeconds),
            escapeCsvCell(session.dayName),
            escapeCsvCell(ex.exerciseName),
            String(set.isWarmup ? idx + 1 : set.setNumber || idx + 1),
            tipoSerie,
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
  knownExercises: ExerciseDefinition[],
  localizeExerciseName?: (id: string, fallbackName: string) => string
): ParsedCsvResult {
  const rows = parseCsvRows(rawText);
  if (rows.length === 0) {
    return { format: 'unknown', sessions: [], discoveredExercises: [] };
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => headers.indexOf(name);

  const isHevy = col('exercise_title') >= 0 && (col('title') >= 0 || col('start_time') >= 0);
  const isAgon = col('treino') >= 0 && col('exercicio') >= 0;

  if (!isHevy && !isAgon) {
    return { format: 'unknown', sessions: [], discoveredExercises: [] };
  }

  const format: CsvFormat = isHevy ? 'hevy' : 'agon';
  if (rows.length < 2) {
    return { format, sessions: [], discoveredExercises: [] };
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
  const discoveredMap = new Map<string, ExerciseDefinition>();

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
    const displayName =
      !matched.isNew && localizeExerciseName
        ? localizeExerciseName(matched.id, matched.name)
        : matched.name;
    if (matched.isNew && !discoveredMap.has(matched.id)) {
      discoveredMap.set(matched.id, {
        id: matched.id,
        name: matched.name,
        primaryMuscles: matched.primaryMuscles,
        category: matched.category,
        defaultSets: 3,
        defaultReps: 10,
        isCustom: true
      });
    }

    const exNotes = isHevy ? get('exercise_notes') : '';
    const supersetId = isHevy ? get('superset_id') : '';

    let exLog = bucket.exercises.get(displayName);
    if (!exLog) {
      exLog = {
        exerciseId: matched.id,
        exerciseName: displayName,
        primaryMuscles: matched.primaryMuscles,
        sets: [],
        notes: exNotes || undefined,
        supersetId: supersetId || undefined
      };
      bucket.exercises.set(displayName, exLog);
    } else {
      if (!exLog.notes && exNotes) exLog.notes = exNotes;
      if (!exLog.supersetId && supersetId) exLog.supersetId = supersetId;
    }

    const setType = normalizeSetType(isHevy ? get('set_type') : get('tipo_serie'));
    const isWarmup = setType === 'warmup';

    let weightKg = isHevy ? parseNumber(get('weight_kg')) : parseNumber(get('carga_kg'));
    if (isHevy && weightKg === 0 && get('weight_lbs')) {
      weightKg = Math.round(parseNumber(get('weight_lbs')) * 0.453592 * 10) / 10;
    }

    const reps = Math.max(0, Math.round(parseNumber(isHevy ? get('reps') : get('repeticoes'))));
    const workingNumber = isWarmup
      ? 0
      : exLog.sets.filter((s) => !s.isWarmup).length + 1;

    const rawRpe = isHevy ? get('rpe') : '';
    const rawDist = isHevy ? get('distance_km') : '';
    const rawDur = isHevy ? get('duration_seconds') : '';

    const rpeVal = rawRpe ? parseNumber(rawRpe) : undefined;
    const distVal = rawDist ? parseNumber(rawDist) : undefined;
    const durVal = rawDur ? parseNumber(rawDur) : undefined;

    const record: WorkoutSetRecord = {
      setNumber: workingNumber,
      reps,
      weightKg,
      completed: true,
      isWarmup,
      setType,
      ...(rpeVal !== undefined && rpeVal > 0 ? { rpe: rpeVal } : {}),
      ...(distVal !== undefined && distVal > 0 ? { distanceKm: distVal } : {}),
      ...(durVal !== undefined && durVal > 0 ? { durationSeconds: durVal } : {})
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

    const dayId = `imported_${format}_${slugifyExercise(bucket.title)}`;
    sessions.push({
      id: `import_${bucket.dateKey}_${idx}_${Date.now()}`,
      userId,
      routineId: format === 'hevy' ? 'routine_imported_hevy' : 'routine_imported_agon',
      routineDayId: dayId,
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

  return { format, sessions, discoveredExercises: Array.from(discoveredMap.values()) };
}

/**
 * Builds or updates a Routine from imported workout sessions by picking the most recent
 * session for each unique workout day name (e.g. Push, Pull, Legs).
 */
export function buildRoutineFromSessions(
  sessions: WorkoutSession[],
  format: CsvFormat,
  existingRoutines: Routine[]
): { routine: Routine; newDaysCount: number } {
  const routineId = format === 'hevy' ? 'routine_imported_hevy' : 'routine_imported_agon';
  const routineName = format === 'hevy' ? 'Importado do Hevy' : 'Planilha Agon';
  const existing = existingRoutines.find((r) => r.id === routineId);
  const hasAnyActive = existingRoutines.some((r) => r.isActive);

  // Pick the most recent session for each unique day title
  const latestByDay = new Map<string, WorkoutSession>();
  const sorted = [...sessions].sort((a, b) => b.startTime.localeCompare(a.startTime));
  for (const session of sorted) {
    const key = session.dayName.trim().toLowerCase();
    if (!latestByDay.has(key)) {
      latestByDay.set(key, session);
    }
  }

  const dayMap = new Map<string, RoutineDay>();
  if (existing) {
    for (const d of existing.days) {
      dayMap.set(d.name.trim().toLowerCase(), d);
    }
  }

  let newDaysCount = 0;
  for (const [key, session] of latestByDay.entries()) {
    const dayId = `imported_${format}_${slugifyExercise(session.dayName)}`;
    const exercises: RoutineExerciseConfig[] = session.exercises.map((ex) => {
      const workingSets = ex.sets.filter((s) => !s.isWarmup);
      const sourceSets = workingSets.length > 0 ? workingSets : ex.sets;
      const targetSets = Math.max(1, sourceSets.length);
      const lastSet = sourceSets[sourceSets.length - 1];
      const maxWeight = sourceSets.reduce((max, s) => Math.max(max, s.weightKg), 0);

      const sets: RoutineSetTarget[] = sourceSets.map((s, idx) => ({
        setNumber: idx + 1,
        weightKg: s.weightKg,
        reps: s.reps
      }));

      return {
        exerciseId: ex.exerciseId,
        customName: ex.exerciseName,
        targetSets,
        targetReps: Math.max(1, lastSet?.reps || 10),
        targetWeightKg: maxWeight > 0 ? maxWeight : undefined,
        sets
      };
    });

    if (!dayMap.has(key)) {
      newDaysCount += 1;
    }

    dayMap.set(key, {
      id: dayId,
      name: session.dayName,
      exercises,
      cardios: []
    });
  }

  const routine: Routine = {
    id: routineId,
    name: existing?.name || routineName,
    description:
      existing?.description ||
      (format === 'hevy'
        ? 'Rotina reconstruída automaticamente a partir do arquivo CSV do Hevy.'
        : 'Rotina reconstruída automaticamente a partir da planilha Agon.'),
    days: Array.from(dayMap.values()),
    isActive: existing ? existing.isActive : !hasAnyActive,
    createdAt: existing?.createdAt || new Date().toISOString()
  };

  return { routine, newDaysCount };
}
