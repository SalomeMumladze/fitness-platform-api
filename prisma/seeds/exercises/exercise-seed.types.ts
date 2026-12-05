import type { z } from 'zod';
import type { exerciseSeedSchema } from './exercise-seed.schema';

export type ExerciseSeed = z.infer<typeof exerciseSeedSchema>;

export type ExerciseTranslationSeed = ExerciseSeed['translations']['KA'];

export type ExerciseMediaSeed = ExerciseSeed['media'][number];
