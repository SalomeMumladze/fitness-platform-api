import { BadRequestException } from '@nestjs/common';

import type { RoutineExerciseDto } from '../dto/routine-exercise.dto';

import { validateRoutineSets } from './validate-routine-sets';

describe('validateRoutineSets', () => {
  const createExercise = (
    overrides: Partial<RoutineExerciseDto> = {},
  ): RoutineExerciseDto => ({
    exerciseId: 'exercise-id',
    trackingType: 'WEIGHT_REPS',
    sortOrder: 0,
    restSeconds: 90,

    sets: [
      {
        sortOrder: 0,
        weight: 40,
        reps: 12,
      },
    ],

    ...overrides,
  });

  it('accepts weight and reps', () => {
    expect(() => validateRoutineSets(createExercise())).not.toThrow();
  });

  it('accepts reps only', () => {
    const exercise = createExercise({
      trackingType: 'REPS',
      sets: [{ sortOrder: 0, reps: 15 }],
    });

    expect(() => validateRoutineSets(exercise)).not.toThrow();
  });

  it('accepts duration only', () => {
    const exercise = createExercise({
      trackingType: 'DURATION',
      sets: [{ sortOrder: 0, durationSeconds: 45 }],
    });

    expect(() => validateRoutineSets(exercise)).not.toThrow();
  });

  it('accepts distance and duration', () => {
    const exercise = createExercise({
      trackingType: 'DISTANCE_DURATION',
      sets: [
        {
          sortOrder: 0,
          distanceMeters: 1000,
          durationSeconds: 300,
        },
      ],
    });

    expect(() => validateRoutineSets(exercise)).not.toThrow();
  });

  it('rejects missing required fields', () => {
    const exercise = createExercise({
      sets: [{ sortOrder: 0, weight: 40 }],
    });

    expect(() => validateRoutineSets(exercise)).toThrow(BadRequestException);
  });

  it('rejects unsupported tracking fields', () => {
    const exercise = createExercise({
      trackingType: 'DURATION',

      sets: [
        {
          sortOrder: 0,
          durationSeconds: 45,
          reps: 12,
        },
      ],
    });

    expect(() => validateRoutineSets(exercise)).toThrow(BadRequestException);
  });

  it('accepts a valid rep range', () => {
    const exercise = createExercise({
      sets: [
        {
          sortOrder: 0,
          weight: 40,
          reps: 8,
          maxReps: 12,
        },
      ],
    });

    expect(() => validateRoutineSets(exercise)).not.toThrow();
  });

  it('rejects an invalid rep range', () => {
    const exercise = createExercise({
      sets: [
        {
          sortOrder: 0,
          weight: 40,
          reps: 12,
          maxReps: 8,
        },
      ],
    });

    expect(() => validateRoutineSets(exercise)).toThrow(BadRequestException);
  });

  it('rejects duplicate set sort orders', () => {
    const exercise = createExercise({
      sets: [
        { sortOrder: 0, weight: 40, reps: 12 },
        { sortOrder: 0, weight: 50, reps: 10 },
      ],
    });

    expect(() => validateRoutineSets(exercise)).toThrow(BadRequestException);
  });
});
