import type { PublicUser } from '../constants/user-select.constant';

export type UserResponse = PublicUser & {
  onboardingCompleted: boolean;
};
