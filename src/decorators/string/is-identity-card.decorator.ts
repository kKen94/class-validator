import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isIdentityCardValidatorModule from 'validator/lib/isIdentityCard.js';
import type * as ValidatorJS from 'validator';
import { fromModule } from '../../utils/from-module.util.js';

const isIdentityCardValidator = /* @__PURE__ */ fromModule(isIdentityCardValidatorModule);

/**
 * The name of the rule of `@IsIdentityCard()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_IDENTITY_CARD = 'isIdentityCard';

/**
 * Check if the string is a valid identity card code.
 * locale is one of ['ES', 'zh-TW', 'he-IL', 'ar-TN'] OR 'any'. If 'any' is used, function will check if any of the locals match.
 * Defaults to 'any'.
 * If given value is not a string, then it returns false.
 */
export function isIdentityCard(value: unknown, locale: 'any' | ValidatorJS.IdentityCardLocale = 'any'): boolean {
  return typeof value === 'string' && isIdentityCardValidator(value, locale);
}

/**
 * Check if the string is a valid identity card code.
 * locale is one of ['ES', 'zh-TW', 'he-IL', 'ar-TN'] OR 'any'. If 'any' is used, function will check if any of the locals match.
 * Defaults to 'any'.
 * If given value is not a string, then it returns false.
 */
export function IsIdentityCard(
  locale?: 'any' | ValidatorJS.IdentityCardLocale,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  return namedValidateBy(
    '@IsIdentityCard()',
    {
      name: IS_IDENTITY_CARD,
      constraints: [locale],
      validator: {
        validate: (value): boolean => isIdentityCard(value, locale),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a identity card number',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
