import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as matchesValidatorModule from 'validator/lib/matches.js';
import { fromModule } from '../../utils/from-module.util.js';

const matchesValidator = /* @__PURE__ */ fromModule(matchesValidatorModule);

/**
 * The name of the rule of `@IsMilitaryTime()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_MILITARY_TIME = 'isMilitaryTime';

/**
 * Checks that the value is a string that writes a time of the day on 24 hours, without a time zone, as `HH:MM` or
 * `HHMM`: `00:00` to `23:59`, such as `07:30` or `0730`.
 */
export function isMilitaryTime(value: unknown): boolean {
  const militaryTimeRegex = /^([01]\d|2[0-3]):?([0-5]\d)$/;
  return typeof value === 'string' && matchesValidator(value, militaryTimeRegex);
}

/**
 * Checks that the value is a string that writes a time of the day on 24 hours, without a time zone, as `HH:MM` or
 * `HHMM`: `00:00` to `23:59`, such as `07:30` or `0730`.
 */
export function IsMilitaryTime(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsMilitaryTime()',
    {
      name: IS_MILITARY_TIME,
      validator: {
        validate: (value): boolean => isMilitaryTime(value),
        defaultMessage: buildMessage(
          eachPrefix =>
            eachPrefix + '$property must be a valid representation of military time in the format HH:MM or HHMM',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
