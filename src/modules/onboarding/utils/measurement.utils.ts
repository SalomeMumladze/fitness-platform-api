import { MeasurementSystem } from '../../../generated/prisma/enums';

import { INCH_TO_CM, POUND_TO_KG } from '../constants/onboarding.constants';

const round = (value: number): number => Math.round(value * 100) / 100;

export const toCentimeters = (
  value: number,
  system: MeasurementSystem,
): number =>
  round(system === MeasurementSystem.IMPERIAL ? value * INCH_TO_CM : value);

export const toKilograms = (value: number, system: MeasurementSystem): number =>
  round(system === MeasurementSystem.IMPERIAL ? value * POUND_TO_KG : value);

export const toOptionalKilograms = (
  value: number | null | undefined,
  system: MeasurementSystem,
): number | null => (value == null ? null : toKilograms(value, system));
