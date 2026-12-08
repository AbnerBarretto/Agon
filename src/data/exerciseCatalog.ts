import type { ExerciseDefinition, CardioDefinition, Routine } from '../types';

export const PRELOADED_EXERCISES: ExerciseDefinition[] = [
  // --- PEITO (Chest) ---
  {
    id: 'supino-reto-barra',
    name: 'Supino Reto com Barra',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    category: 'peito',
    equipment: 'barra',
    defaultSets: 4,
    defaultReps: 10
  },
  {
    id: 'supino-inclinado-halteres',
    name: 'Supino Inclinado com Halteres',
    primaryMuscles: ['chest', 'front_delts'],
    secondaryMuscles: ['triceps'],
    category: 'peito',
    equipment: 'halteres',
    defaultSets: 4,
    defaultReps: 10
  },
  {
    id: 'crucifixo-reto-halteres',
    name: 'Crucifixo Reto com Halteres',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts'],
    category: 'peito',
    equipment: 'halteres',
    defaultSets: 3,
    defaultReps: 12
  },
  {
    id: 'crossover-polia-alta',
    name: 'Crossover na Polia Alta',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts'],
    category: 'peito',
    equipment: 'polia',
    defaultSets: 3,
    defaultReps: 12
  },
  {
    id: 'supino-declinado-barra',
    name: 'Supino Declinado com Barra',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps'],
    category: 'peito',
    equipment: 'barra',
    defaultSets: 3,
    defaultReps: 10
  },
  {
    id: 'peck-deck-voador',
    name: 'Voador / Peck Deck',
    primaryMuscles: ['chest'],
    category: 'peito',
    equipment: 'maquina',
    defaultSets: 4,
    defaultReps: 12
  },
  {
    id: 'flexao-de-braco',
    name: 'Flexão de Braço (Push-up)',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'front_delts', 'abs'],
    category: 'peito',
    equipment: 'peso_corporal',
    defaultSets: 3,
    defaultReps: 15
  },

  // --- COSTAS (Back / Lats / Traps / Lower Back) ---
  {
    id: 'puxada-alta-frontal',
    name: 'Puxada Alta Frontal (Lat Pulldown)',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps', 'rear_delts', 'traps'],
    category: 'costas',
    equipment: 'polia',
    defaultSets: 4,
    defaultReps: 10
  },
  {
    id: 'remada-curvada-barra',
    name: 'Remada Curvada com Barra',
    primaryMuscles: ['lats', 'traps'],
    secondaryMuscles: ['biceps', 'rear_delts', 'lower_back'],
    category: 'costas',
    equipment: 'barra',
    defaultSets: 4,
    defaultReps: 8
  },
  {
    id: 'remada-baixa-triangulo',
    name: 'Remada Baixa no Triângulo',
    primaryMuscles: ['lats', 'traps'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    category: 'costas',
    equipment: 'polia',
    defaultSets: 4,
    defaultReps: 10
  },
  {
    id: 'remada-unilateral-serrote',
    name: 'Remada Unilateral com Halter (Serrote)',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    category: 'costas',
    equipment: 'halteres',
    defaultSets: 3,
    defaultReps: 10
  },
  {
    id: 'barra-fixa-pronada',
    name: 'Barra Fixa Pronada (Pull-up)',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps', 'forearms', 'traps'],
    category: 'costas',
    equipment: 'peso_corporal',
    defaultSets: 4,
    defaultReps: 8
  },
  {
    id: 'levantamento-terra',
    name: 'Levantamento Terra (Deadlift)',
    primaryMuscles: ['lower_back', 'glutes', 'hamstrings'],
    secondaryMuscles: ['traps', 'lats', 'forearms', 'quads'],
    category: 'costas',
    equipment: 'barra',
    defaultSets: 4,
    defaultReps: 6
  },
  {
    id: 'encolhimento-trapezio-halteres',
    name: 'Encolhimento com Halteres',
    primaryMuscles: ['traps'],
    secondaryMuscles: ['forearms'],
    category: 'costas',
    equipment: 'halteres',
    defaultSets: 4,
    defaultReps: 12
  },

  // --- OMBROS (Shoulders / Delts) ---
  {
    id: 'desenvolvimento-militar-barra',
    name: 'Desenvolvimento Militar com Barra',
    primaryMuscles: ['front_delts', 'side_delts'],
    secondaryMuscles: ['triceps', 'traps'],
    category: 'ombros',
    equipment: 'barra',
    defaultSets: 4,
    defaultReps: 8
  },
  {
    id: 'desenvolvimento-halteres',
    name: 'Desenvolvimento com Halteres Sentado',
    primaryMuscles: ['front_delts', 'side_delts'],
    secondaryMuscles: ['triceps'],
    category: 'ombros',
    equipment: 'halteres',
    defaultSets: 4,
    defaultReps: 10
  },
  {
    id: 'elevacao-lateral-halteres',
    name: 'Elevação Lateral com Halteres',
    primaryMuscles: ['side_delts'],
    secondaryMuscles: ['traps'],
    category: 'ombros',
    equipment: 'halteres',
    defaultSets: 4,
    defaultReps: 12
  },
  {
    id: 'elevacao-lateral-polia',
    name: 'Elevação Lateral na Polia Baixa',
    primaryMuscles: ['side_delts'],
    category: 'ombros',
    equipment: 'polia',
    defaultSets: 3,
    defaultReps: 15
  },
  {
    id: 'elevacao-frontal-halteres',
    name: 'Elevação Frontal com Halteres',
    primaryMuscles: ['front_delts'],
    secondaryMuscles: ['side_delts'],
    category: 'ombros',
    equipment: 'halteres',
    defaultSets: 3,
    defaultReps: 12
  },
  {
    id: 'crucifixo-inverso-maquina',
    name: 'Crucifixo Inverso no Voador (Peck Deck Invertido)',
    primaryMuscles: ['rear_delts'],
    secondaryMuscles: ['traps'],
    category: 'ombros',
    equipment: 'maquina',
    defaultSets: 4,
    defaultReps: 12
  },
  {
    id: 'face-pull-polia',
    name: 'Face Pull na Polia com Corda',
    primaryMuscles: ['rear_delts', 'traps'],
    secondaryMuscles: ['side_delts'],
    category: 'ombros',
    equipment: 'polia',
    defaultSets: 4,
    defaultReps: 15
  },

  // --- BRAÇOS: BÍCEPS, TRÍCEPS E ANTEBRAÇOS ---
  {
    id: 'rosca-direta-barra-w',
    name: 'Rosca Direta com Barra W',
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    category: 'bracos',
    equipment: 'barra',
    defaultSets: 4,
    defaultReps: 10
  },
  {
    id: 'rosca-alternada-halteres',
    name: 'Rosca Alternada com Halteres',
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    category: 'bracos',
    equipment: 'halteres',
    defaultSets: 3,
    defaultReps: 10
  },
  {
    id: 'rosca-martelo-halteres',
    name: 'Rosca Martelo com Halteres',
    primaryMuscles: ['biceps', 'forearms'],
    category: 'bracos',
    equipment: 'halteres',
    defaultSets: 3,
    defaultReps: 12
  },
  {
    id: 'rosca-scott-maquina',
    name: 'Rosca Scott na Máquina',
    primaryMuscles: ['biceps'],
    category: 'bracos',
    equipment: 'maquina',
    defaultSets: 3,
    defaultReps: 10
  },
  {
    id: 'triceps-polia-corda',
    name: 'Tríceps na Polia com Corda',
    primaryMuscles: ['triceps'],
    category: 'bracos',
    equipment: 'polia',
    defaultSets: 4,
    defaultReps: 12
  },
  {
    id: 'triceps-polia-barra-reta',
    name: 'Tríceps na Polia Barra Reta',
    primaryMuscles: ['triceps'],
    category: 'bracos',
    equipment: 'polia',
    defaultSets: 4,
    defaultReps: 10
  },
  {
    id: 'triceps-testa-barra-w',
    name: 'Tríceps Testa com Barra W',
    primaryMuscles: ['triceps'],
    category: 'bracos',
    equipment: 'barra',
    defaultSets: 3,
    defaultReps: 10
  },
  {
    id: 'triceps-frances-halter',
    name: 'Tríceps Francês com Halter',
    primaryMuscles: ['triceps'],
    category: 'bracos',
    equipment: 'halteres',
    defaultSets: 3,
    defaultReps: 12
  },
  {
    id: 'mergulho-paralelas',
    name: 'Paralelas (Dips)',
    primaryMuscles: ['triceps', 'chest'],
    secondaryMuscles: ['front_delts'],
    category: 'bracos',
    equipment: 'peso_corporal',
    defaultSets: 3,
    defaultReps: 10
  },
  {
    id: 'flexao-de-punho-antibraco',
    name: 'Flexão de Punho para Antebraço',
    primaryMuscles: ['forearms'],
    category: 'bracos',
    equipment: 'barra',
    defaultSets: 3,
    defaultReps: 15
  },

  // --- PERNAS: QUADRÍCEPS, ISQUIOTIBIAIS, GLÚTEOS, PANTURRILHAS ---
  {
    id: 'agachamento-livre-barra',
    name: 'Agachamento Livre com Barra',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'lower_back', 'abs'],
    category: 'pernas',
    equipment: 'barra',
    defaultSets: 4,
    defaultReps: 8
  },
  {
    id: 'leg-press-45',
    name: 'Leg Press 45°',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings'],
    category: 'pernas',
    equipment: 'maquina',
    defaultSets: 4,
    defaultReps: 10
  },
  {
    id: 'cadeira-extensora',
    name: 'Cadeira Extensora',
    primaryMuscles: ['quads'],
    category: 'pernas',
    equipment: 'maquina',
    defaultSets: 4,
    defaultReps: 12
  },
  {
    id: 'mesa-flexora',
    name: 'Mesa Flexora (Posterior de Coxa)',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['calves'],
    category: 'pernas',
    equipment: 'maquina',
    defaultSets: 4,
    defaultReps: 12
  },
  {
    id: 'cadeira-flexora',
    name: 'Cadeira Flexora Sentada',
    primaryMuscles: ['hamstrings'],
    category: 'pernas',
    equipment: 'maquina',
    defaultSets: 4,
    defaultReps: 10
  },
  {
    id: 'stiff-com-barra',
    name: 'Stiff com Barra / Halteres',
    primaryMuscles: ['hamstrings', 'glutes'],
    secondaryMuscles: ['lower_back'],
    category: 'pernas',
    equipment: 'barra',
    defaultSets: 4,
    defaultReps: 10
  },
  {
    id: 'afundo-passada-halteres',
    name: 'Afundo / Passada com Halteres',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings'],
    category: 'pernas',
    equipment: 'halteres',
    defaultSets: 3,
    defaultReps: 12
  },
  {
    id: 'elevacao-pelvica-barra',
    name: 'Elevação Pélvica com Barra',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['hamstrings'],
    category: 'pernas',
    equipment: 'barra',
    defaultSets: 4,
    defaultReps: 10
  },
  {
    id: 'cadeira-abdutora',
    name: 'Cadeira Abdutora',
    primaryMuscles: ['glutes'],
    category: 'pernas',
    equipment: 'maquina',
    defaultSets: 3,
    defaultReps: 15
  },
  {
    id: 'gemeos-sentado-panturrilha',
    name: 'Gêmeos Sentado na Máquina',
    primaryMuscles: ['calves'],
    category: 'pernas',
    equipment: 'maquina',
    defaultSets: 4,
    defaultReps: 15
  },
  {
    id: 'panturrilha-em-pe',
    name: 'Panturrilha em Pé no Smith / Degrau',
    primaryMuscles: ['calves'],
    category: 'pernas',
    equipment: 'maquina',
    defaultSets: 4,
    defaultReps: 15
  },

  // --- CORE & ABDÔMEN ---
  {
    id: 'abdominal-infra-paralela',
    name: 'Abdominal Infra na Paralela / Barra',
    primaryMuscles: ['abs'],
    category: 'core',
    equipment: 'peso_corporal',
    defaultSets: 3,
    defaultReps: 15
  },
  {
    id: 'abdominal-crunches-colchao',
    name: 'Abdominal Crunch Tradicional',
    primaryMuscles: ['abs'],
    category: 'core',
    equipment: 'peso_corporal',
    defaultSets: 3,
    defaultReps: 20
  },
  {
    id: 'prancha-isometrica',
    name: 'Prancha Isométrica',
    primaryMuscles: ['abs', 'lower_back'],
    category: 'core',
    equipment: 'peso_corporal',
    defaultSets: 3,
    defaultReps: 45 // segundos interpretados como reps ou tempo
  },
  {
    id: 'abdominal-rolete-roda',
    name: 'Abdominal com Roda de Exercício',
    primaryMuscles: ['abs', 'lats'],
    secondaryMuscles: ['lower_back'],
    category: 'core',
    equipment: 'peso_corporal',
    defaultSets: 3,
    defaultReps: 12
  }
];

export const PRELOADED_CARDIOS: CardioDefinition[] = [
  {
    id: 'esteira-inclinada',
    name: 'Esteira (Caminhada Inclinada / Corrida)',
    type: 'esteira',
    defaultDurationMinutes: 20,
    defaultDistanceKm: 2.5,
    defaultIntensity: 'moderado'
  },
  {
    id: 'bicicleta-ergometrica',
    name: 'Bicicleta Ergométrica',
    type: 'bicicleta',
    defaultDurationMinutes: 20,
    defaultDistanceKm: 6.0,
    defaultIntensity: 'moderado'
  },
  {
    id: 'simulador-escada',
    name: 'Simulador de Escada (Stairmaster)',
    type: 'escada',
    defaultDurationMinutes: 15,
    defaultDistanceKm: 1.0,
    defaultIntensity: 'intenso'
  },
  {
    id: 'eliptico',
    name: 'Elíptico / Transport',
    type: 'eliptico',
    defaultDurationMinutes: 20,
    defaultDistanceKm: 3.0,
    defaultIntensity: 'moderado'
  },
  {
    id: 'remo-seco',
    name: 'Remo Seco (Rowing Machine)',
    type: 'remo',
    defaultDurationMinutes: 15,
    defaultDistanceKm: 2.0,
    defaultIntensity: 'intenso'
  },
  {
    id: 'pular-corda',
    name: 'Pular Corda',
    type: 'pular_corda',
    defaultDurationMinutes: 10,
    defaultDistanceKm: 0.8,
    defaultIntensity: 'intenso'
  }
];

export const PRELOADED_ROUTINE_TEMPLATES: Routine[] = [
  {
    id: 'template-abc-classico',
    name: 'Agon ABC Clássico (Hipertrofia)',
    description: 'Divisão balanceada de 3 a 6 dias na semana para ganho de massa muscular.',
    isActive: true,
    createdAt: new Date().toISOString(),
    days: [
      {
        id: 'day-a-peito-triceps',
        name: 'Peito & Tríceps Total',
        exercises: [
          { exerciseId: 'supino-reto-barra', targetSets: 4, targetReps: 10, targetWeightKg: 60, restSeconds: 90 },
          { exerciseId: 'supino-inclinado-halteres', targetSets: 4, targetReps: 10, targetWeightKg: 24, restSeconds: 60 },
          { exerciseId: 'crossover-polia-alta', targetSets: 3, targetReps: 12, targetWeightKg: 15, restSeconds: 60 },
          { exerciseId: 'desenvolvimento-halteres', targetSets: 4, targetReps: 10, targetWeightKg: 18, restSeconds: 60 },
          { exerciseId: 'triceps-polia-corda', targetSets: 4, targetReps: 12, targetWeightKg: 20, restSeconds: 60 },
          { exerciseId: 'triceps-frances-halter', targetSets: 3, targetReps: 12, targetWeightKg: 12, restSeconds: 60 }
        ],
        cardios: [
          { cardioId: 'esteira-inclinada', name: 'Esteira Inclinada Pós-Treino', durationMinutes: 15, intensity: 'moderado' }
        ]
      },
      {
        id: 'day-b-costas-biceps',
        name: 'Costas & Bíceps Power',
        exercises: [
          { exerciseId: 'puxada-alta-frontal', targetSets: 4, targetReps: 10, targetWeightKg: 55, restSeconds: 90 },
          { exerciseId: 'remada-curvada-barra', targetSets: 4, targetReps: 8, targetWeightKg: 50, restSeconds: 90 },
          { exerciseId: 'remada-baixa-triangulo', targetSets: 3, targetReps: 10, targetWeightKg: 45, restSeconds: 60 },
          { exerciseId: 'face-pull-polia', targetSets: 4, targetReps: 15, targetWeightKg: 20, restSeconds: 60 },
          { exerciseId: 'rosca-direta-barra-w', targetSets: 4, targetReps: 10, targetWeightKg: 25, restSeconds: 60 },
          { exerciseId: 'rosca-martelo-halteres', targetSets: 3, targetReps: 12, targetWeightKg: 12, restSeconds: 60 }
        ],
        cardios: [
          { cardioId: 'bicicleta-ergometrica', name: 'Bicicleta Ergométrica', durationMinutes: 15, intensity: 'moderado' }
        ]
      },
      {
        id: 'day-c-pernas-ombros',
        name: 'Pernas & Ombros Escala',
        exercises: [
          { exerciseId: 'agachamento-livre-barra', targetSets: 4, targetReps: 8, targetWeightKg: 70, restSeconds: 120 },
          { exerciseId: 'leg-press-45', targetSets: 4, targetReps: 10, targetWeightKg: 180, restSeconds: 90 },
          { exerciseId: 'mesa-flexora', targetSets: 4, targetReps: 12, targetWeightKg: 35, restSeconds: 60 },
          { exerciseId: 'cadeira-extensora', targetSets: 4, targetReps: 12, targetWeightKg: 50, restSeconds: 60 },
          { exerciseId: 'elevacao-lateral-halteres', targetSets: 4, targetReps: 15, targetWeightKg: 10, restSeconds: 60 },
          { exerciseId: 'panturrilha-em-pe', targetSets: 4, targetReps: 15, targetWeightKg: 60, restSeconds: 45 },
          { exerciseId: 'abdominal-infra-paralela', targetSets: 3, targetReps: 15, restSeconds: 45 }
        ],
        cardios: [
          { cardioId: 'simulador-escada', name: 'Escada Pós-Treino', durationMinutes: 10, intensity: 'leve' }
        ]
      }
    ]
  },
  {
    id: 'template-ppl-push-pull-legs',
    name: 'Push / Pull / Legs (Empurrar / Puxar / Pernas)',
    description: 'A divisão favorita dos atletas avançados para máximo foco em padrões de movimento.',
    isActive: false,
    createdAt: new Date().toISOString(),
    days: [
      {
        id: 'ppl-push',
        name: 'Push (Peito, Ombros e Tríceps)',
        exercises: [
          { exerciseId: 'supino-reto-barra', targetSets: 4, targetReps: 8, targetWeightKg: 65, restSeconds: 90 },
          { exerciseId: 'supino-inclinado-halteres', targetSets: 4, targetReps: 10, targetWeightKg: 24, restSeconds: 60 },
          { exerciseId: 'desenvolvimento-militar-barra', targetSets: 4, targetReps: 8, targetWeightKg: 40, restSeconds: 90 },
          { exerciseId: 'elevacao-lateral-polia', targetSets: 4, targetReps: 12, targetWeightKg: 10, restSeconds: 60 },
          { exerciseId: 'triceps-testa-barra-w', targetSets: 3, targetReps: 10, targetWeightKg: 25, restSeconds: 60 }
        ],
        cardios: [
          { cardioId: 'esteira-inclinada', name: 'Caminhada Inclinada', durationMinutes: 15, intensity: 'moderado' }
        ]
      },
      {
        id: 'ppl-pull',
        name: 'Pull (Costas, Trapézio e Bíceps)',
        exercises: [
          { exerciseId: 'levantamento-terra', targetSets: 3, targetReps: 6, targetWeightKg: 90, restSeconds: 120 },
          { exerciseId: 'puxada-alta-frontal', targetSets: 4, targetReps: 10, targetWeightKg: 60, restSeconds: 90 },
          { exerciseId: 'remada-curvada-barra', targetSets: 4, targetReps: 8, targetWeightKg: 55, restSeconds: 90 },
          { exerciseId: 'crucifixo-inverso-maquina', targetSets: 4, targetReps: 12, targetWeightKg: 40, restSeconds: 60 },
          { exerciseId: 'rosca-scott-maquina', targetSets: 3, targetReps: 10, targetWeightKg: 30, restSeconds: 60 }
        ],
        cardios: []
      },
      {
        id: 'ppl-legs',
        name: 'Legs (Pernas Completo e Core)',
        exercises: [
          { exerciseId: 'agachamento-livre-barra', targetSets: 4, targetReps: 8, targetWeightKg: 80, restSeconds: 120 },
          { exerciseId: 'stiff-com-barra', targetSets: 4, targetReps: 10, targetWeightKg: 50, restSeconds: 90 },
          { exerciseId: 'afundo-passada-halteres', targetSets: 3, targetReps: 10, targetWeightKg: 14, restSeconds: 60 },
          { exerciseId: 'cadeira-extensora', targetSets: 4, targetReps: 12, targetWeightKg: 55, restSeconds: 60 },
          { exerciseId: 'gemeos-sentado-panturrilha', targetSets: 4, targetReps: 15, targetWeightKg: 45, restSeconds: 45 }
        ],
        cardios: [
          { cardioId: 'bicicleta-ergometrica', name: 'Bike Soltura', durationMinutes: 10, intensity: 'leve' }
        ]
      }
    ]
  }
];
