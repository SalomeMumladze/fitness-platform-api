import type {
  Language,
  ExerciseDifficulty,
  ExerciseMechanic,
  ExerciseForce,
  ExerciseLocation,
  ExerciseMuscleRole,
  ExerciseMediaType,
} from '../../generated/prisma/client';

// Represents a localized exercise relation.
export interface ExerciseRelationDto {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
}

// Represents an exercise category.
export interface ExerciseCategoryDto extends ExerciseRelationDto {
  description: string | null;
}

// Represents a muscle and its role in the exercise.
export interface ExerciseMuscleDto extends ExerciseRelationDto {
  role: ExerciseMuscleRole;
}

// Represents an exercise image, video or GIF.
export interface ExerciseMediaDto {
  id: string;
  type: ExerciseMediaType;
  url: string;
  thumbnailUrl: string | null;
  duration: number | null;
  language: Language | null;
  sortOrder: number;
  isPrimary: boolean;
}

// Represents the complete exercise details response.
export interface ExerciseDetailsDto {
  id: string;
  slug: string;
  name: string;
  description: string;

  difficulty: ExerciseDifficulty;
  mechanic: ExerciseMechanic | null;
  force: ExerciseForce | null;
  locations: ExerciseLocation[];

  category: ExerciseCategoryDto;
  muscles: ExerciseMuscleDto[];
  equipment: ExerciseRelationDto[];
  media: ExerciseMediaDto[];

  instructions: string[];
  tips: string[];
  commonMistakes: string[];
  safetyNotes: string[];
}
