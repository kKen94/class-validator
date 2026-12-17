import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isLengthValidatorModule from 'validator/lib/isLength.js';
import { fromModule } from '../../utils/from-module.util.js';
import { itemsOf } from '../../utils/collection-items.util.js';
import type { ValidationArguments } from '../../interfaces/validation-arguments.interface.js';

const isLengthValidator = /* @__PURE__ */ fromModule(isLengthValidatorModule);

/**
 * The name of the rule of `@Length()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_LENGTH = 'isLength';

/**
 * Checks if the string's length falls in a range. Note: this function takes into account surrogate pairs.
 * If given value is not a string, then it returns false.
 */
export function length(value: unknown, min: number, max?: number): boolean {
  return typeof value === 'string' && isLengthValidator(value, { min, max });
}

/**
 * The message of a failed `@Length`: it names the bound that the value breaks, or with `each` the first item that
 * fails, counting characters as the check does. A value that is not a string breaks neither: missing, it is too
 * short, else it gets both bounds.
 */
function lengthMessage(args: ValidationArguments, each: boolean, fails: (item: unknown) => boolean): string {
  // Without strict null checks a caller can pass null for a bound, which then limits nothing.
  const [lower] = args.constraints as [number | null | undefined];
  const value: unknown = args.value;
  const items = each ? itemsOf(value) : undefined;
  const item: unknown = items === undefined ? value : items.find(fails);
  const tooShort = '$property must be longer than or equal to $constraint1 characters';
  if (typeof item === 'string') {
    // A string that fails without being too short is too long.
    return lower != null && !isLengthValidator(item, { min: lower })
      ? tooShort
      : '$property must be shorter than or equal to $constraint2 characters';
  }
  if (lower != null && (item === undefined || item === null)) return tooShort;
  return '$property must be longer than or equal to $constraint1 and shorter than or equal to $constraint2 characters';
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
        defaultMessage: buildMessage(
          (eachPrefix, args) =>
            eachPrefix + lengthMessage(args, validationOptions?.each === true, item => !length(item, min, max)),
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
