import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { constraintToString } from '../../utils/validation.util.js';

/**
 * The name of the rule of `@MaxDate()`: the key of its failures in `ValidationError.constraints`.
 */
export const MAX_DATE = 'maxDate';

/**
 * Checks if the value is a date that's before the specified date.
 */
export function maxDate(date: unknown, maxDate: Date | (() => Date)): boolean {
  return date instanceof Date && date.getTime() <= (maxDate instanceof Date ? maxDate : maxDate()).getTime();
}

/**
 * Checks if the value is a date that's before the specified date.
 */
export function MaxDate(date: Date | (() => Date), validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@MaxDate()',
    {
      name: MAX_DATE,
      constraints: [date],
      validator: {
        validate: (value): boolean => maxDate(value, date),
        // The message names the date itself, the one a function returns now, rather than the source of the function.
        defaultMessage: buildMessage(eachPrefix => {
          const shown = constraintToString(date instanceof Date ? date : date());
          return 'maximal allowed date for ' + eachPrefix + '$property is ' + shown;
        }, validationOptions),
      },
    },
    validationOptions,
  );
}
