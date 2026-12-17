import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isHashValidatorModule from 'validator/lib/isHash.js';
import type * as ValidatorJS from 'validator';
import { fromModule } from '../../utils/from-module.util.js';

const isHashValidator = /* @__PURE__ */ fromModule(isHashValidatorModule);

/**
 * The name of the rule of `@IsHash()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_HASH = 'isHash';

/**
 * Check if the string is a hash of type algorithm.
 * Algorithm is one of ['md4', 'md5', 'sha1', 'sha256', 'sha384', 'sha512', 'ripemd128', 'ripemd160', 'tiger128',
 * 'tiger160', 'tiger192', 'crc32', 'crc32b']
 */
export function isHash(value: unknown, algorithm: ValidatorJS.HashAlgorithm): boolean {
  return typeof value === 'string' && isHashValidator(value, algorithm);
}

/**
 * Check if the string is a hash of type algorithm.
 * Algorithm is one of ['md4', 'md5', 'sha1', 'sha256', 'sha384', 'sha512', 'ripemd128', 'ripemd160', 'tiger128',
 * 'tiger160', 'tiger192', 'crc32', 'crc32b']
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
        validate: (value): boolean => isHash(value, algorithm as ValidatorJS.HashAlgorithm),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a hash of type $constraint1',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
