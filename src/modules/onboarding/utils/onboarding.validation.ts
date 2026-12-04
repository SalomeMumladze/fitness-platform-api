import { BadRequestException } from '@nestjs/common';

import { FitnessGoal } from '../../../generated/prisma/enums';

import { CompleteOnboardingDto } from '../dto/complete-onboarding.dto';

import {
  MINIMUM_AGE,
  FOCUS_AREAS,
  WORKOUT_TYPES,
  WORKOUT_EQUIPMENT,
} from '../constants/onboarding.constants';

const validateOptions = (
  values: string[],
  allowed: readonly string[],
  field: string,
  exclusive?: string,
): void => {
  if (values.some((value) => !allowed.includes(value))) {
    throw new BadRequestException(`Invalid ${field}.`);
  }

  if (exclusive && values.includes(exclusive) && values.length > 1) {
    throw new BadRequestException(
      `${exclusive} cannot be combined with other ${field}.`,
    );
  }
};

const validateAge = (dateOfBirth: string): void => {
  const birthDate = new Date(dateOfBirth);
  const today = new Date();

  const cutoff = new Date(
    Date.UTC(
      today.getUTCFullYear() - MINIMUM_AGE,
      today.getUTCMonth(),
      today.getUTCDate(),
    ),
  );

  if (Number.isNaN(birthDate.getTime()) || birthDate > cutoff) {
    throw new BadRequestException(
      `You must be at least ${MINIMUM_AGE} years old.`,
    );
  }
};

const validateFitnessGoal = (dto: CompleteOnboardingDto): void => {
  const { fitnessGoal, personalInfo } = dto;

  const { goal, targetWeight, targetDate, focusAreas } = fitnessGoal;

  if (
    goal === FitnessGoal.LOSE_WEIGHT &&
    (targetWeight == null || targetWeight >= personalInfo.weight)
  ) {
    throw new BadRequestException(
      'Target weight must be lower than current weight.',
    );
  }

  if (
    goal === FitnessGoal.GAIN_WEIGHT &&
    (targetWeight == null || targetWeight <= personalInfo.weight)
  ) {
    throw new BadRequestException(
      'Target weight must be higher than current weight.',
    );
  }

  const today = new Date().toISOString().slice(0, 10);

  if (targetDate && targetDate.slice(0, 10) <= today) {
    throw new BadRequestException('Target date must be in the future.');
  }

  validateOptions(focusAreas, FOCUS_AREAS, 'focus areas', 'FULL_BODY');
};

const validateWorkout = (dto: CompleteOnboardingDto): void => {
  const { workoutExperience, workoutSchedule } = dto;

  if (!workoutExperience.wantsWorkoutPlan) return;

  const { location, daysPerWeek, duration, preferredDays } = workoutSchedule;

  if (!location || !daysPerWeek || !duration) {
    throw new BadRequestException('Workout schedule is required.');
  }

  if (preferredDays.length > daysPerWeek) {
    throw new BadRequestException(
      'Preferred days cannot exceed workout frequency.',
    );
  }

  validateOptions(
    workoutExperience.preferredTypes,
    WORKOUT_TYPES,
    'workout types',
    'NO_PREFERENCE',
  );

  validateOptions(
    workoutSchedule.equipment,
    WORKOUT_EQUIPMENT,
    'equipment',
    'NONE',
  );
};

export const validateOnboarding = (dto: CompleteOnboardingDto): void => {
  validateAge(dto.personalInfo.dateOfBirth);
  validateFitnessGoal(dto);
  validateWorkout(dto);
};
