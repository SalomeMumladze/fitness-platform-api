import {
  ANATOMICAL_MUSCLES,
  MUSCLE_GROUPS,
  normalizeMuscleFilterSlugs,
  normalizeMuscleSlug,
} from '../constants/muscle.constants';

import { buildMuscleFilter } from './build-muscle-filter';

describe('muscle catalog', () => {
  it('contains 20 unique Hevy groups and unique anatomical targets', () => {
    const groups = MUSCLE_GROUPS.map(({ slug }) => slug);
    const children = ANATOMICAL_MUSCLES.map(({ slug }) => slug);
    expect(groups).toHaveLength(20);
    expect(new Set([...groups, ...children]).size).toBe(groups.length + children.length);

    for (const child of ANATOMICAL_MUSCLES) {
      expect(groups).toContain(child.parentSlug);
    }
  });

  it('normalizes equivalent aliases without collapsing specific regions', () => {
    expect(normalizeMuscleSlug('abs')).toBe('abdominals');
    expect(normalizeMuscleSlug('lower_back')).toBe('lower-back');
    expect(normalizeMuscleSlug('obliques')).toBe('obliques');
    expect(normalizeMuscleSlug('long-head-bicep')).toBe('long-head-bicep');

    expect(normalizeMuscleFilterSlugs([
      'ALL', 'quads', 'quadriceps', 'front-shoulders',
      'rear-shoulders', 'shoulders', 'lower_back', 'lowerback',
    ])).toEqual(['quadriceps', 'shoulders', 'lower-back']);
  });
});

describe('buildMuscleFilter', () => {
  it('matches group or child and applies role on the same relation', () => {
    expect(buildMuscleFilter(['biceps', 'biceps'], 'PRIMARY')).toEqual({
      muscles: {
        some: {
          muscle: {
            OR: [
              { slug: { in: ['biceps'] } },
              { parent: { is: { slug: { in: ['biceps'] } } } },
            ],
          },
          role: 'PRIMARY',
        },
      },
    });
  });

  it('does not expand an exact child to its parent', () => {
    expect(buildMuscleFilter(['long-head-bicep'], 'SECONDARY')).toEqual({
      muscles: {
        some: {
          muscle: {
            OR: [
              { slug: { in: ['long-head-bicep'] } },
              { parent: { is: { slug: { in: ['long-head-bicep'] } } } },
            ],
          },
          role: 'SECONDARY',
        },
      },
    });
  });

  it('keeps empty selections unrestricted and permits role-only filters', () => {
    expect(buildMuscleFilter(['ALL'])).toBeUndefined();
    expect(buildMuscleFilter([], 'PRIMARY')).toEqual({
      muscles: { some: { role: 'PRIMARY' } },
    });
  });
});
