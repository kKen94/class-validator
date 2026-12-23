import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { checkOptions, namedValidateBy } from '../../utils/decorator.util.js';
import * as isBase32ValidatorModule from 'validator/lib/isBase32.js';
import { fromModule } from '../../utils/from-module.util.js';

const isBase32Validator = /* @__PURE__ */ fromModule(isBase32ValidatorModule);

/**
 * The options of `isBase32` and `@IsBase32()`.
 */
export interface IsBase32Options {
  /**
   * Whether the string uses the alphabet of Douglas Crockford, the digits and the uppercase letters but I, L, O and U,
   * without padding, instead of that of RFC 4648. False by default.
   */
  crockford?: boolean;
}

/**
 * The name of the rule of `@IsBase32()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_BASE32 = 'isBase32';

/**
 * Checks if a string is base32 encoded: as RFC 4648 writes it, or, with the `crockford` option, in the alphabet of
 * Douglas Crockford, which leaves out I, L, O and U.
 * If given value is not a string, then it returns false.
 */
export function isBase32(value: unknown, options?: IsBase32Options): boolean {
  return typeof value === 'string' && isBase32Validator(value, options);
}

/**
 * Checks if a string is base32 encoded: as RFC 4648 writes it, or, with the `crockford` option, in the alphabet of
 * Douglas Crockford, which leaves out I, L, O and U.
 * If given value is not a string, then it returns false.
 */
export function IsBase32(options?: IsBase32Options, validationOptions?: ValidationOptions): MemberDecorator {
  checkOptions('@IsBase32()', options);
  return namedValidateBy(
    '@IsBase32()',
    {
      name: IS_BASE32,
      constraints: [options],
      validator: {
        validate: (value): boolean => isBase32(value, options),
        defaultMessage: () => '$property must be base32 encoded',
      },
    },
    validationOptions,
  );
}
