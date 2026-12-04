import type { PublicUser } from '../constants/user-select.constant';
import type { UserResponse } from '../types/user-response.type';

export const toUserResponse = (user: PublicUser): UserResponse => ({
  id: user.id,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
  avatarUrl: user.avatarUrl,
  role: user.role,
  emailVerifiedAt: user.emailVerifiedAt,
  onboardingCompletedAt: user.onboardingCompletedAt,
  onboardingCompleted: user.onboardingCompletedAt !== null,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});
