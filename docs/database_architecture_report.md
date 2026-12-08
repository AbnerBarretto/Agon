# Relatório Técnico do Banco de Dados — Agon (Elite Workout & Gym Tracker)

Este documento descreve a arquitetura, estrutura de armazenamento, modelos de entidades, relacionamentos e algoritmos analíticos do banco de dados do **Agon**.

---

## 1. Visão Geral da Arquitetura de Armazenamento

O **Agon** adota uma arquitetura **Local-First & Offline-First**, garantindo latência zero, privacidade total dos dados do atleta e funcionamento ininterrupto mesmo sem conexão à internet ou em modo avião dentro da academia.

* **Camada de Persistência**: Web Storage API (`localStorage`), encapsulada e tipada pelo serviço central `AgonStorageService` ([`src/services/storage.ts`](../src/services/storage.ts)).
* **Compatibilidade**: Executado diretamente em navegadores modernos, PWAs e nativamente em Android/iOS através do runtime do **Capacitor**.
* **Serialização**: Armazenamento em strings JSON estruturadas, com validação de esquema em TypeScript ([`src/types/index.ts`](../src/types/index.ts)).

```mermaid
graph TD
    UI[Interface do Usuário / Componentes React] -->|Chamadas Síncronas| Service[AgonStorageService]
    Service -->|Chaves Especializadas| Storage[(LocalStorage / Persistência Nativa)]
    
    subgraph "Coleções de Dados"
        Storage --> U[agon_users_list / agon_current_user]
        Storage --> R[agon_routines]
        Storage --> S[agon_workout_sessions]
        Storage --> H[agon_exercise_history / agon_cardio_history]
        Storage --> C[agon_custom_exercises / agon_custom_cardios]
        Storage --> W[agon_bodyweight_logs]
    end
```

---

## 2. Mapa de Chaves de Armazenamento ("Tabelas")

O sistema organiza os dados em 9 chaves dedicadas (`STORAGE_KEYS`), atuando como coleções NoSQL:

| Chave de Armazenamento | Descrição | Formato do Valor |
| :--- | :--- | :--- |
| `agon_current_user` | Perfil do usuário atualmente autenticado e ativo | `UserProfile` (JSON Object) |
| `agon_users_list` | Base de credenciais cadastradas localmente | `Array<UserProfile & { passwordHash }>` |
| `agon_routines` | Rotinas de treino personalizadas e ativas | `Array<Routine>` |
| `agon_workout_sessions` | Histórico imutável de sessões de treino finalizadas | `Array<WorkoutSession>` (ordenado cronologicamente) |
| `agon_exercise_history` | Índice rápido de última performance por exercício | `Record<exerciseId, ExercisePerformanceRecord>` |
| `agon_cardio_history` | Índice rápido de última performance por cardio | `Record<cardioId, CardioPerformanceRecord>` |
| `agon_custom_exercises` | Exercícios personalizados criados pelo usuário | `Array<ExerciseDefinition>` |
| `agon_custom_cardios` | Atividades aeróbicas personalizadas criadas | `Array<CardioDefinition>` |
| `agon_bodyweight_logs` | Histórico de pesagens corporais do atleta | `Array<{ date: string, weightKg: number }>` |

---

## 3. Diagrama Entidade-Relacionamento (DER)

```mermaid
erDiagram
    UserProfile ||--o{ WorkoutSession : "executa"
    UserProfile ||--o{ Routine : "possui"
    UserProfile ||--o{ BodyweightLog : "registra"
    
    Routine ||--|{ RoutineDay : "composto por"
    RoutineDay ||--o{ RoutineExerciseConfig : "contém"
    RoutineDay ||--o{ RoutineCardioConfig : "contém"
    RoutineExerciseConfig ||--o{ RoutineSetTarget : "define tuplas de"

    WorkoutSession ||--|{ WorkoutExerciseLog : "registra execução de"
    WorkoutSession ||--o{ WorkoutCardioLog : "registra aeróbico de"
    WorkoutExerciseLog ||--|{ WorkoutSetRecord : "contém séries de"

    ExerciseDefinition ||--o{ RoutineExerciseConfig : "referenciado por"
    ExerciseDefinition ||--o{ WorkoutExerciseLog : "referenciado por"
    CardioDefinition ||--o{ RoutineCardioConfig : "referenciado por"
    CardioDefinition ||--o{ WorkoutCardioLog : "referenciado por"
```

---

## 4. Esquema Detalhado dos Modelos de Dados

### 4.1. Usuário e Gamificação (`UserProfile`)
Mantém o progresso de consistência e a regra de ofensiva (streak):
```typescript
export interface UserProfile {
  id: string;                 // Ex: "usr_1740000000000"
  email: string;              // E-mail em minúsculas (chave de login)
  name: string;               // Nome do atleta
  currentStreakDays: number;  // Dias consecutivos de ofensiva atual
  highestStreakDays: number;  // Recorde histórico de ofensiva
  missesThisWeek: number;     // Faltas acumuladas na semana corrente
  currentWeekNumber: number;  // Semana ISO (1 a 53)
  currentYear: number;        // Ano de referência
  lastWorkoutDate?: string;   // Data YYYY-MM-DD do último treino registrado
  createdAt: string;          // ISO Timestamp
}
```

### 4.2. Rotinas e Séries Independentes (`Routine`, `RoutineDay`, `RoutineExerciseConfig`)
Suporta a estrutura de treino montada pelo usuário, com **tuplas de séries independentes** (`sets`):
```typescript
export interface RoutineSetTarget {
  setNumber: number;          // 1, 2, 3...
  weightKg?: number;          // Carga alvo específica desta série (ex: 80)
  reps?: number;              // Repetições alvo específicas desta série (ex: 8)
}

export interface RoutineExerciseConfig {
  exerciseId: string;         // ID do exercício no catálogo
  customName?: string;        // Nome opcional sobrescrito
  targetSets: number;         // Quantidade total de séries
  targetReps: number;         // Repetições padrão de fallback
  targetWeightKg?: number;    // Carga padrão de fallback
  restSeconds?: number;       // Tempo de descanso específico em segundos
  sets?: RoutineSetTarget[];  // Tuplas independentes (Set 1 não afeta Set 2)
}

export interface RoutineDay {
  id: string;                 // Ex: "day_1740000000000_1"
  name: string;               // Ex: "Treino A - Peito & Tríceps"
  exercises: RoutineExerciseConfig[];
  cardios: RoutineCardioConfig[];
}

export interface Routine {
  id: string;                 // Ex: "routine_1740000000000"
  name: string;               // Ex: "Hipertrofia ABC"
  description?: string;       // Objetivo da rotina
  days: RoutineDay[];         // Dias de treino
  isActive?: boolean;         // Indicador de rotina ativa principal
  createdAt: string;          // ISO Timestamp
}
```

### 4.3. Sessões de Treino Finalizadas (`WorkoutSession`)
Registros imutáveis gerados a cada conclusão de treino:
```typescript
export interface WorkoutSetRecord {
  setNumber: number;          // Ordem da série
  reps: number;               // Repetições reais executadas
  weightKg: number;           // Carga real levantada (kg)
  completed: boolean;         // Status de validação
}

export interface WorkoutExerciseLog {
  exerciseId: string;
  exerciseName: string;
  primaryMuscles: MuscleGroup[];
  sets: WorkoutSetRecord[];
}

export interface WorkoutSession {
  id: string;                 // Ex: "session_1740000000000"
  userId: string;
  routineId?: string;
  routineDayId?: string;
  routineName?: string;
  dayName: string;            // Ex: "Treino A"
  date: string;               // Data YYYY-MM-DD
  startTime: string;          // ISO Timestamp de início
  endTime: string;            // ISO Timestamp de término
  durationSeconds: number;    // Duração total em segundos
  exercises: WorkoutExerciseLog[];
  cardios: WorkoutCardioLog[];
  totalVolumeKg: number;      // Tonelagem acumulada levantada na sessão
  userBodyweightKg?: number;  // Peso corporal do usuário aferido no dia
}
```

---

## 5. Algoritmos e Regras de Negócio Integradas ao Banco

### 5.1. Placeholders Inteligentes Baseados em Performance (`getExerciseHistory`)
Ao iniciar um treino:
1. O banco consulta primeiramente as tuplas configuradas na rotina (`cfg.sets[i]`).
2. Caso não definidas, busca no cache `agon_exercise_history` a performance da última sessão registrada daquele exercício.
3. Se o exercício nunca foi realizado, o placeholder inicia zerado (`0 kg` e `10 reps`).
4. Ao concluir o set, o placeholder se transforma no valor real registrado e atualiza o histórico para as próximas sessões.

### 5.2. Gamificação e Regra de Faltas (Streak & Escudos)
O banco calcula a ofensiva em tempo real com base no padrão **ISO Week** (Segunda a Domingo):
* **Escudos de Folga**: Cada semana concede até 2 folgas sem quebrar o streak (`shieldsRemaining = Math.max(0, 2 - misses)`).
* **Reset de Semana**: Na virada da semana (domingo para segunda), se o atleta acumulou mais de 2 faltas nos dias passados, o streak é reiniciado para zero.
* **Prevenção de Duplicidade**: Treinar duas vezes no mesmo dia consolida o volume, mas conta 1 dia no streak diário.

### 5.3. Métricas de Tonelagem e Volume de Carga (`getVolumeMetrics`)
Realiza agregação sob demanda de todas as sessões em `agon_workout_sessions`:
* **Volume Diário**: Soma de `weightKg * reps` das séries completadas no dia de hoje.
* **Volume Semanal**: Tonelagem acumulada desde a Segunda-feira 00:00:00 da semana atual.
* **Volume Mensal**: Tonelagem acumulada desde o 1º dia do mês corrente.
* **Tendências Históricas**: Gera vetores diários dos últimos 7 dias, últimas 4 semanas e últimos 3 meses para renderização imediata nos gráficos da aba Progresso.

### 5.4. Motor de Fadiga e Mapa Muscular 2D (`getMuscleFatigueMap`)
Mapeia o volume de trabalho em 16 grupos musculares anatômicos:
* Para cada exercício executado no período (`Hoje`, `Semana` ou `Mês`), distribui o número de séries e o volume em kg para os `primaryMuscles`.
* **Score de Intensidade Normalizado** (`intensityScore` de 0.0 a 1.0):
  $$\text{intensityScore} = \min\left(1.0, \max\left(0.15, \frac{\text{séries do músculo}}{\text{máximo de séries no período}}\right)\right)$$
* Esse score alimenta diretamente o motor de cores vetorial do modelo anatômico SVG:
  * **Descanso** (`intensity = 0`): Tom escuro/ardósia neutro.
  * **Leve** (`intensity ≤ 0.3`): Destaque verde esmeralda (`#10B981`).
  * **Médio** (`0.3 < intensity ≤ 0.6`): Destaque amarelo âmbar (`#F59E0B`).
  * **Intenso** (`intensity > 0.6`): Destaque vermelho carmesim (`#EF4444`).

---

## 6. Backup, Exportação e Restauração de Dados

O banco possui rotinas integradas de backup completo:
* **Exportação** (`exportDataJSON`): Consolida todas as chaves do banco de dados em um único documento JSON versionado com timestamp ISO.
* **Importação** (`importDataJSON`): Valida a estrutura recebida e restaura integralmente o perfil, rotinas, histórico de sessões e pesagens corporais, permitindo migração contínua entre dispositivos.
