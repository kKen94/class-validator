import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from './validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { isLatLong } from './is-lat-long.decorator.js';

export const IS_LONGITUDE = 'isLongitude';

/**
 * Checks if a given value is a longitude.
 */
export function isLongitude(value: unknown): boolean {
  return (typeof value === 'number' || typeof value === 'string') && isLatLong(`0,${String(value)}`);
}

/**
 * Checks if a given value is a longitude.
 */
export function IsLongitude(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsLongitude()',
    {
      name: IS_LONGITUDE,
      validator: {
        validate: (value): boolean => isLongitude(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a longitude string or number',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
