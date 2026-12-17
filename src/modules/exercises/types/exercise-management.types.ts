export type ExerciseScope = 'SYSTEM' | 'CUSTOM';

export enum ExerciseVisibility {
  ACTIVE = 'ACTIVE',
  HIDDEN = 'HIDDEN',
  ALL = 'ALL',
}

export interface ExerciseActor {
  id: string;
  role: string;
}

export interface ExerciseManagementOptions {
  actor: ExerciseActor;
  scope: ExerciseScope;
}
