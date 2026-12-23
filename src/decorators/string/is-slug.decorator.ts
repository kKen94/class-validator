import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isSlugValidatorModule from 'validator/lib/isSlug.js';
import { fromModule } from '../../utils/from-module.util.js';

const isSlugValidator = /* @__PURE__ */ fromModule(isSlugValidatorModule);

/**
 * The name of the rule of `@IsSlug()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_SLUG = 'isSlug';

/**
 * Checks if the string is a slug, such as `my-first-post`: lowercase ASCII letters and digits, with single `-` or `_`
 * between them.
 * If given value is not a string, then it returns false.
 */
export function isSlug(value: unknown): boolean {
  return typeof value === 'string' && isSlugValidator(value);
}

/**
 * Checks if the string is a slug, such as `my-first-post`: lowercase ASCII letters and digits, with single `-` or `_`
 * between them.
 * If given value is not a string, then it returns false.
 */
export function IsSlug(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsSlug()',
    {
      name: IS_SLUG,
      validator: {
        validate: (value): boolean => isSlug(value),
        defaultMessage: () => '$property must be a slug, such as my-first-post',
      },
    },
    validationOptions,
  );
}
