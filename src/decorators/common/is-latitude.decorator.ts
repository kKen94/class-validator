import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from './validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsLatitude()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_LATITUDE = 'isLatitude';

/** A latitude in decimal degrees, as the first half of the pairs of `isLatLong`, without its parenthesis. */
const LATITUDE = /^[+-]?(?:90(?:\.0+)?|[1-8]?\d(?:\.\d+)?)$/;

/**
 * Checks if a given value is a latitude: a finite number from -90 to 90, or a string of one in decimal degrees, such
 * as '-45.5'.
 */
export function isLatitude(value: unknown): boolean {
  if (typeof value === 'number') return Number.isFinite(value) && value >= -90 && value <= 90;
  return typeof value === 'string' && LATITUDE.test(value);
}

/**
 * Checks if a given value is a latitude: a finite number from -90 to 90, or a string of one in decimal degrees, such
 * as '-45.5'.
 */
export function IsLatitude(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsLatitude()',
    {
      name: IS_LATITUDE,
      validator: {
        validate: (value): boolean => isLatitude(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a latitude string or number',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
