import { z } from 'zod';

import {
  ExerciseDifficulty,
  ExerciseMechanic,
  ExerciseForce,
  ExerciseLocation,
  ExerciseMediaType,
  ExerciseTrackingType,
} from '../../../src/generated/prisma/client';

import { normalizeMuscleSlug } from '../../../src/modules/exercises/constants/muscle.constants';

const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const muscleSlugSchema = z
  .string()
  .transform(normalizeMuscleSlug)
  .pipe(slugSchema);

const translationSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim().min(1),
  instructions: z.array(z.string()).min(1),
  tips: z.array(z.string()).default([]),
  commonMistakes: z.array(z.string()).default([]),
  safetyNotes: z.array(z.string()).default([]),
});

const mediaSchema = z.object({
  type: z.enum(ExerciseMediaType),
  url: z.url(),
  thumbnailUrl: z.url().optional(),
  sortOrder: z.number().int().nonnegative().default(0),
  isPrimary: z.boolean().default(false),
});

export const exerciseSeedSchema = z
  .object({
    slug: slugSchema,
    category: slugSchema,

    difficulty: z.enum(ExerciseDifficulty),
    trackingType: z.enum(ExerciseTrackingType).optional(),
    mechanic: z.enum(ExerciseMechanic).optional(),
    force: z.enum(ExerciseForce).optional(),

    locations: z.array(z.enum(ExerciseLocation)).min(1),

    primaryMuscles: z.array(muscleSlugSchema).default([]),
    secondaryMuscles: z.array(muscleSlugSchema).default([]),
    equipment: z.array(slugSchema).default([]),

    media: z.array(mediaSchema).default([]),

    translations: z.object({
      KA: translationSchema,
      EN: translationSchema,
    }),
  })
  .refine(
    ({ primaryMuscles, secondaryMuscles }) => {
      const muscles = [...primaryMuscles, ...secondaryMuscles];

      return new Set(muscles).size === muscles.length;
    },
    {
      message: 'Duplicate muscles are not allowed.',
      path: ['primaryMuscles'],
    },
  )
  .refine(({ equipment }) => new Set(equipment).size === equipment.length, {
    message: 'Duplicate equipment is not allowed.',
    path: ['equipment'],
  });

export const exerciseSeedListSchema = z.array(exerciseSeedSchema);
