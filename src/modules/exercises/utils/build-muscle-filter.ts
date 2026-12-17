import type { Prisma, ExerciseMuscleRole } from 'src/generated/prisma/client';

import { normalizeMuscleFilterSlugs } from '../constants/muscle.constants';

// Group slugs include their immediate anatomical children. Exact slugs do
// not include the parent (a broad assignment is not exact muscle evidence).
export const buildMuscleFilter = (
  values: readonly string[] = [],
  role?: ExerciseMuscleRole,
): Prisma.ExerciseWhereInput | undefined => {
  const slugs = normalizeMuscleFilterSlugs(values);

  if (!slugs.length && !role) return undefined;

  return {
    muscles: {
      some: {
        ...(slugs.length && {
          muscle: {
            OR: [
              { slug: { in: slugs } },
              { parent: { is: { slug: { in: slugs } } } },
            ],
          },
        }),
        ...(role && { role }),
      },
    },
  };
};
