import { Prisma } from '../../../generated/prisma/client';

import {
  PlannerTaskStatus,
  PlannerTaskType,
} from '../../../generated/prisma/enums';

import { formatPlannerDate } from '../utils/planner-date.utils';

export const trainingProgramInclude = {
  phases: {
    orderBy: [{ startWeek: 'asc' }, { sortOrder: 'asc' }],
  },

  workouts: {
    orderBy: [
      { weekNumber: 'asc' },
      { weekday: 'asc' },
      { sortOrder: 'asc' },
      { id: 'asc' },
    ],

    include: {
      routine: {
        select: {
          id: true,
          name: true,
          deletedAt: true,

          _count: {
            select: {
              exercises: true,
            },
          },
        },
      },
    },
  },

  _count: {
    select: {
      enrollments: true,
    },
  },
} satisfies Prisma.TrainingProgramInclude;

export type TrainingProgramRecord = Prisma.TrainingProgramGetPayload<{
  include: typeof trainingProgramInclude;
}>;

export function mapTrainingProgram(program: TrainingProgramRecord) {
  const workouts = program.workouts.map((workout) => ({
    ...workout,

    routine: workout.routine
      ? {
          id: workout.routine.id,
          name: workout.routine.name,

          isAvailable: workout.routine.deletedAt === null,

          exerciseCount: workout.routine._count.exercises,
        }
      : null,
  }));

  return {
    id: program.id,

    name: program.name,
    description: program.description,

    difficulty: program.difficulty,
    status: program.status,
    goal: program.goal,

    durationWeeks: program.durationWeeks,
    isTemplate: program.isTemplate,

    phaseCount: program.phases.length,

    workoutCount: workouts.filter(
      (item) => item.type === PlannerTaskType.WORKOUT,
    ).length,

    restDayCount: workouts.filter(
      (item) => item.type === PlannerTaskType.REST_DAY,
    ).length,

    enrollmentCount: program._count.enrollments,

    phases: program.phases,
    workouts,

    createdAt: program.createdAt,
    updatedAt: program.updatedAt,
  };
}

export const trainingEnrollmentInclude = {
  program: {
    select: {
      id: true,
      name: true,
      difficulty: true,
      durationWeeks: true,

      workouts: {
        select: {
          id: true,
          type: true,
        },
      },
    },
  },

  tasks: {
    select: {
      id: true,
      type: true,
      status: true,
      title: true,
      scheduledDate: true,
      programWorkoutId: true,
    },

    orderBy: [{ scheduledDate: 'asc' }, { sortOrder: 'asc' }],
  },
} satisfies Prisma.TrainingProgramEnrollmentInclude;

export type TrainingEnrollmentRecord =
  Prisma.TrainingProgramEnrollmentGetPayload<{
    include: typeof trainingEnrollmentInclude;
  }>;

export function mapTrainingEnrollment(enrollment: TrainingEnrollmentRecord) {
  const workouts = enrollment.tasks.filter(
    (task) => task.type === PlannerTaskType.WORKOUT,
  );

  const total = enrollment.program.workouts.filter(
    (workout) => workout.type === PlannerTaskType.WORKOUT,
  ).length;

  const completed = workouts.filter(
    (task) => task.status === PlannerTaskStatus.COMPLETED,
  ).length;

  const skipped = workouts.filter(
    (task) => task.status === PlannerTaskStatus.SKIPPED,
  ).length;

  const pending = workouts.filter(
    (task) => task.status === PlannerTaskStatus.PENDING,
  ).length;

  const inProgress = workouts.filter(
    (task) => task.status === PlannerTaskStatus.IN_PROGRESS,
  ).length;

  const { workouts: _, ...program } = enrollment.program;

  return {
    id: enrollment.id,

    programId: enrollment.programId,
    program,

    status: enrollment.status,

    startDate: formatPlannerDate(enrollment.startDate),

    endDate: formatPlannerDate(enrollment.endDate),

    timezone: enrollment.timezone,

    pausedAt: enrollment.pausedAt,
    completedAt: enrollment.completedAt,
    cancelledAt: enrollment.cancelledAt,

    progress: {
      total,
      completed,
      skipped,
      pending,
      inProgress,

      removed: Math.max(0, total - workouts.length),

      percentage: total ? Math.round((completed / total) * 100) : 0,
    },

    tasks: enrollment.tasks.map((task) => ({
      ...task,

      scheduledDate: formatPlannerDate(task.scheduledDate),
    })),

    createdAt: enrollment.createdAt,
    updatedAt: enrollment.updatedAt,
  };
}
