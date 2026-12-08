import { IsInt, IsObject, Min, Max } from 'class-validator';

export class SaveOnboardingDraftDto {
  @IsInt()
  @Min(0)
  @Max(7)
  currentStep!: number;

  @IsObject()
  data!: Record<string, unknown>;
}
