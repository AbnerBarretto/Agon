import type { TranslationSchema } from '../pt-BR';
import { enCommon } from './common';
import { enWorkout } from './workout';
import { enRoutines } from './routines';
import { enBody } from './body';
import { enPublic } from './public';
import { enExercises } from './exercises';

export const enUS: TranslationSchema = {
  common: enCommon,
  workout: enWorkout,
  routines: enRoutines,
  body: enBody,
  public: enPublic,
  exercises: enExercises
};
