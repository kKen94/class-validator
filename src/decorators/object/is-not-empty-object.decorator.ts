import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { isObject } from '../typechecker/is-object.decorator.js';

/**
 * The name of the rule of `@IsNotEmptyObject()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_NOT_EMPTY_OBJECT = 'isNotEmptyObject';

/**
 * Checks if the value is valid Object & not empty.
 * Returns false if the value is not an object or an empty valid object.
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
 * Checks if the value is valid Object & not empty.
 * Returns false if the value is not an object or an empty valid object.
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
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a non-empty object',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
