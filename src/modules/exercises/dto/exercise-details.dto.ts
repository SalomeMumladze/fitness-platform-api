import type {
  Language,
  ExerciseDifficulty,
  ExerciseMechanic,
  ExerciseForce,
  ExerciseLocation,
  ExerciseMuscleRole,
  ExerciseMediaType,
  ExerciseTrackingType,
} from 'src/generated/prisma/enums';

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
  parentSlug: string | null;
  groupSlug: string;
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

  // Ownership and visibility.
  ownerId: string | null;
  isCustom: boolean;
  isActive: boolean;

  // Exercise classification.
  difficulty: ExerciseDifficulty;
  trackingType: ExerciseTrackingType;
  mechanic: ExerciseMechanic | null;
  force: ExerciseForce | null;
  locations: ExerciseLocation[];

  // Exercise relations.
  category: ExerciseCategoryDto;
  muscles: ExerciseMuscleDto[];
  equipment: ExerciseRelationDto[];
  media: ExerciseMediaDto[];

  // Exercise guidance.
  instructions: string[];
  tips: string[];
  commonMistakes: string[];
  safetyNotes: string[];
}
