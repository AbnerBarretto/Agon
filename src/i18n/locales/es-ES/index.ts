import type { TranslationSchema } from '../pt-BR';
import { esCommon } from './common';
import { esWorkout } from './workout';
import { esRoutines } from './routines';
import { esBody } from './body';
import { esPublic } from './public';
import { esExercises } from './exercises';

export const esES: TranslationSchema = {
  common: esCommon,
  workout: esWorkout,
  routines: esRoutines,
  body: esBody,
  public: esPublic,
  exercises: esExercises
};
