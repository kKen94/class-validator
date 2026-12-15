import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isLengthValidatorModule from 'validator/lib/isLength.js';
import { fromModule } from '../../utils/from-module.util.js';

const isLengthValidator = /* @__PURE__ */ fromModule(isLengthValidatorModule);

export const IS_LENGTH = 'isLength';

/**
 * Checks if the string's length falls in a range. Note: this function takes into account surrogate pairs.
 * If given value is not a string, then it returns false.
 */
export function length(value: unknown, min: number, max?: number): boolean {
  return typeof value === 'string' && isLengthValidator(value, { min, max });
}

/**
 * Checks if the string's length falls in a range. Note: this function takes into account surrogate pairs.
 * If given value is not a string, then it returns false.
 */
export function Length(min: number, max?: number, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@Length()',
    {
      name: IS_LENGTH,
      constraints: [min, max],
      validator: {
        validate: (value): boolean => length(value, min, max),
        defaultMessage: buildMessage((eachPrefix, args) => {
          // Without strict null checks a caller can pass null for a bound, which then limits nothing.
          const [lower, upper] = args.constraints as [number | null | undefined, number | null | undefined];
          // A value with a length, such as a string or an array, names the bound it breaks; other values break neither.
          const size = (args.value as { length?: number } | null | undefined)?.length;
          if (lower != null && (!args.value || (size !== undefined && size < lower))) {
            return eachPrefix + '$property must be longer than or equal to $constraint1 characters';
          }
          if (upper != null && size !== undefined && size > upper) {
            return eachPrefix + '$property must be shorter than or equal to $constraint2 characters';
          }
          return (
            eachPrefix +
            '$property must be longer than or equal to $constraint1 and shorter than or equal to $constraint2 characters'
          );
        }, validationOptions),
      },
    },
    validationOptions
  );
}
