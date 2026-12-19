import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

import {
  ExerciseDifficulty,
  ExerciseMechanic,
  ExerciseForce,
  ExerciseLocation,
  ExerciseTrackingType,
} from 'src/generated/prisma/client';

export class CreateExerciseDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @IsString()
  @MaxLength(5000)
  description!: string;

  @IsUUID()
  categoryId!: string;

  @IsEnum(ExerciseDifficulty)
  difficulty!: ExerciseDifficulty;

  @IsOptional()
  @IsEnum(ExerciseTrackingType)
  trackingType?: ExerciseTrackingType;

  @IsOptional()
  @IsEnum(ExerciseMechanic)
  mechanic?: ExerciseMechanic;

  @IsOptional()
  @IsEnum(ExerciseForce)
  force?: ExerciseForce;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsEnum(ExerciseLocation, { each: true })
  locations!: ExerciseLocation[];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  primaryMuscleIds!: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  secondaryMuscleIds?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  equipmentIds?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(1000, { each: true })
  instructions?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(1000, { each: true })
  tips?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(1000, { each: true })
  commonMistakes?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(1000, { each: true })
  safetyNotes?: string[];
}
