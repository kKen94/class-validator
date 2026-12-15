import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import { constraintToString } from '../../validation/ValidationUtils.js';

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
    validationOptions
  );
}
