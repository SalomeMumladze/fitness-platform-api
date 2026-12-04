import { IsDefined, IsObject, ValidateNested } from 'class-validator';

import { Type } from 'class-transformer';

import { PersonalInfoDto } from './personal-info.dto';
import { FitnessGoalDto } from './fitness-goal.dto';
import { ActivityDto } from './activity.dto';
import { WorkoutExperienceDto } from './workout-experience.dto';
import { WorkoutScheduleDto } from './workout-schedule.dto';
import { NutritionDto } from './nutrition.dto';
import { HealthDto } from './health.dto';

export class CompleteOnboardingDto {
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => PersonalInfoDto)
  personalInfo!: PersonalInfoDto;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => FitnessGoalDto)
  fitnessGoal!: FitnessGoalDto;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => ActivityDto)
  activity!: ActivityDto;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => WorkoutExperienceDto)
  workoutExperience!: WorkoutExperienceDto;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => WorkoutScheduleDto)
  workoutSchedule!: WorkoutScheduleDto;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => NutritionDto)
  nutrition!: NutritionDto;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => HealthDto)
  health!: HealthDto;
}
