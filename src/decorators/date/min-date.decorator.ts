import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { constraintToString } from '../../utils/validation.util.js';

/**
 * The name of the rule of `@MinDate()`: the key of its failures in `ValidationError.constraints`.
 */
export const MIN_DATE = 'minDate';

/**
 * Checks if the value is a date that's after the specified date.
 */
export function minDate(date: unknown, minDate: Date | (() => Date)): boolean {
  return date instanceof Date && date.getTime() >= (minDate instanceof Date ? minDate : minDate()).getTime();
}

/**
 * Checks if the value is a date that's after the specified date.
 */
export function MinDate(date: Date | (() => Date), validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@MinDate()',
    {
      name: MIN_DATE,
      constraints: [date],
      validator: {
        validate: (value): boolean => minDate(value, date),
        // The message names the date itself, the one a function returns now, rather than the source of the function.
        defaultMessage: buildMessage(eachPrefix => {
          const shown = constraintToString(date instanceof Date ? date : date());
          return 'minimal allowed date for ' + eachPrefix + '$property is ' + shown;
        }, validationOptions),
      },
    },
    validationOptions,
  );
}
