import { ptCommon } from './common';
import { ptWorkout } from './workout';
import { ptRoutines } from './routines';
import { ptBody } from './body';
import { ptPublic } from './public';
import { ptExercises } from './exercises';

export const ptBR = {
  common: ptCommon,
  workout: ptWorkout,
  routines: ptRoutines,
  body: ptBody,
  public: ptPublic,
  exercises: ptExercises
};

export type TranslationSchema = typeof ptBR;
