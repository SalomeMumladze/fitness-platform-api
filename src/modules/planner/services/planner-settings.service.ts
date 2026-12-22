import { Injectable } from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';

import { UpdatePlannerSettingsDto } from '../dto/update-planner-settings.dto';

import {
  DEFAULT_PLANNER_TIMEZONE,
  DEFAULT_WORKOUT_DURATION_MINUTES,
} from '../constants/planner.constants';

import { validatePlannerTimezone } from '../utils/planner-time.utils';

const DEFAULT_SETTINGS = {
  timezone: DEFAULT_PLANNER_TIMEZONE,
  defaultWorkoutDuration: DEFAULT_WORKOUT_DURATION_MINUTES,
  defaultReminderMinutes: [30],
  remindersEnabled: true,
  showMuscleLoad: true,
  showInsights: true,
  showRecovery: true,
};

@Injectable()
export class PlannerSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings(
    userId: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    const settings = await db.plannerSettings.findUnique({
      where: { userId },
      select: {
        timezone: true,
        defaultWorkoutDuration: true,
        defaultReminderMinutes: true,
        remindersEnabled: true,
        showMuscleLoad: true,
        showInsights: true,
        showRecovery: true,
      },
    });

    return (
      settings ?? {
        ...DEFAULT_SETTINGS,
        defaultReminderMinutes: [...DEFAULT_SETTINGS.defaultReminderMinutes],
      }
    );
  }

  async updateSettings(userId: string, dto: UpdatePlannerSettingsDto) {
    if (dto.timezone !== undefined) {
      validatePlannerTimezone(dto.timezone);
    }

    const data = {
      ...dto,
      defaultReminderMinutes:
        dto.defaultReminderMinutes !== undefined
          ? [...dto.defaultReminderMinutes].sort((a, b) => a - b)
          : undefined,
    };

    return this.prisma.plannerSettings.upsert({
      where: { userId },

      create: {
        userId,
        ...DEFAULT_SETTINGS,
        ...Object.fromEntries(
          Object.entries(data).filter(([, value]) => value !== undefined),
        ),
      },

      update: data,

      select: {
        timezone: true,
        defaultWorkoutDuration: true,
        defaultReminderMinutes: true,
        remindersEnabled: true,
        showMuscleLoad: true,
        showInsights: true,
        showRecovery: true,
      },
    });
  }

  async resetSettings(userId: string) {
    await this.prisma.plannerSettings.deleteMany({
      where: { userId },
    });

    return this.getSettings(userId);
  }
}
