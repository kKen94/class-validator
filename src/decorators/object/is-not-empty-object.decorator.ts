import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { isObject } from '../typechecker/is-object.decorator.js';

/**
 * The name of the rule of `@IsNotEmptyObject()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_NOT_EMPTY_OBJECT = 'isNotEmptyObject';

/**
 * Checks if the value is an object, and not null, an array or a function, with at least one key. With the `nullable`
 * option set to false, one of its values must not be null or undefined.
 */
export function isNotEmptyObject(value: unknown, options?: { nullable?: boolean }): boolean {
  if (!isObject(value)) {
    return false;
  }

  if (options?.nullable === false) {
    return !Object.values(value).every(propertyValue => propertyValue === null || propertyValue === undefined);
  }

  // Object.keys, unlike value.hasOwnProperty, also works on objects without a prototype, such as those of
  // Object.create(null) and Object.groupBy.
  return Object.keys(value).length > 0;
}

/**
 * Checks if the value is an object, and not null, an array or a function, with at least one key. With the `nullable`
 * option set to false, one of its values must not be null or undefined.
 */
export function IsNotEmptyObject(
  options?: { nullable?: boolean },
  validationOptions?: ValidationOptions,
): MemberDecorator {
  return namedValidateBy(
    '@IsNotEmptyObject()',
    {
      name: IS_NOT_EMPTY_OBJECT,
      constraints: [options],
      validator: {
        validate: (value): boolean => isNotEmptyObject(value, options),
        defaultMessage: () => '$property must be a non-empty object',
      },
    },
    validationOptions,
  );
}
