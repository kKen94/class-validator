import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isIdentityCardValidatorModule from 'validator/lib/isIdentityCard.js';
import { fromModule } from '../../utils/from-module.util.js';
import { checkLocale } from '../../utils/locale.util.js';

const isIdentityCardValidator = /* @__PURE__ */ fromModule(isIdentityCardValidatorModule);

/**
 * The countries and the locales whose identity cards `isIdentityCard` and `@IsIdentityCard()` know, as validator.js
 * names them.
 */
export type IdentityCardLocale =
  | 'ES'
  | 'FI'
  | 'IN'
  | 'IR'
  | 'IT'
  | 'LK'
  | 'NO'
  | 'PK'
  | 'PL'
  | 'TH'
  | 'ar-LY'
  | 'ar-TN'
  | 'he-IL'
  | 'zh-CN'
  | 'zh-HK'
  | 'zh-TW';

/**
 * The name of the rule of `@IsIdentityCard()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_IDENTITY_CARD = 'isIdentityCard';

/**
 * Checks if the string is the code of an identity card, of the given locale or, with `any`, the default, of any of them.
 * If given value is not a string, then it returns false.
 */
export function isIdentityCard(value: unknown, locale: 'any' | IdentityCardLocale = 'any'): boolean {
  return typeof value === 'string' && isIdentityCardValidator(value, locale);
}

/**
 * Checks if the string is the code of an identity card, of the given locale or, with `any`, the default, of any of them.
 * If given value is not a string, then it returns false.
 */
export function IsIdentityCard(
  locale?: 'any' | IdentityCardLocale,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  checkLocale('@IsIdentityCard()', locale, () => isIdentityCard('', locale));
  return namedValidateBy(
    '@IsIdentityCard()',
    {
      name: IS_IDENTITY_CARD,
      constraints: [locale],
      validator: {
        validate: (value): boolean => isIdentityCard(value, locale),
        defaultMessage: () => '$property must be a identity card number',
      },
    },
    validationOptions,
  );
}
