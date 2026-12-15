import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as matchesValidatorModule from 'validator/lib/matches.js';
import { fromModule } from '../../utils/from-module.util.js';

const matchesValidator = /* @__PURE__ */ fromModule(matchesValidatorModule);

export const IS_MILITARY_TIME = 'isMilitaryTime';

/**
 * Checks if the string represents a time without a given timezone in the format HH:MM (military)
 * If the given value does not match the pattern HH:MM, then it returns false.
 */
export function isMilitaryTime(value: unknown): boolean {
  const militaryTimeRegex = /^([01]\d|2[0-3]):?([0-5]\d)$/;
  return typeof value === 'string' && matchesValidator(value, militaryTimeRegex);
}

/**
 * Checks if the string represents a time without a given timezone in the format HH:MM (military)
 * If the given value does not match the pattern HH:MM, then it returns false.
 */
export function IsMilitaryTime(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsMilitaryTime()',
    {
      name: IS_MILITARY_TIME,
      validator: {
        validate: (value): boolean => isMilitaryTime(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a valid representation of military time in the format HH:MM',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
