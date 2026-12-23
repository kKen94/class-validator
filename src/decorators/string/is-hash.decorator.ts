import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isHashValidatorModule from 'validator/lib/isHash.js';
import { fromModule } from '../../utils/from-module.util.js';

const isHashValidator = /* @__PURE__ */ fromModule(isHashValidatorModule);

/**
 * The algorithms whose hashes `isHash` knows, each by the number of hexadecimal digits that it gives.
 */
export type HashAlgorithm =
  | 'crc32'
  | 'crc32b'
  | 'md4'
  | 'md5'
  | 'ripemd128'
  | 'ripemd160'
  | 'sha1'
  | 'sha256'
  | 'sha384'
  | 'sha512'
  | 'tiger128'
  | 'tiger160'
  | 'tiger192';

/**
 * The name of the rule of `@IsHash()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_HASH = 'isHash';

/**
 * Checks if the string can be a hash of the algorithm, such as `sha256`: as many hexadecimal digits as the algorithm
 * gives.
 * If given value is not a string, then it returns false.
 */
export function isHash(value: unknown, algorithm: HashAlgorithm): boolean {
  return typeof value === 'string' && isHashValidator(value, algorithm);
}

/**
 * Checks if the string can be a hash of the algorithm, such as `sha256`: as many hexadecimal digits as the algorithm
 * gives.
 * If given value is not a string, then it returns false.
 */
export function IsHash(algorithm: string, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsHash()',
    {
      name: IS_HASH,
      constraints: [algorithm],
      validator: {
        // The decorator takes any string, as in 0.15. validator.js does not check it: an algorithm it does not know gives
        // a pattern that no hash matches.
        validate: (value): boolean => isHash(value, algorithm as HashAlgorithm),
        defaultMessage: () => '$property must be a hash of type $constraint1',
      },
    },
    validationOptions,
  );
}
