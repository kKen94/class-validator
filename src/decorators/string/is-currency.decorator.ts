import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isCurrencyValidatorModule from 'validator/lib/isCurrency.js';
import { fromModule } from '../../utils/from-module.util.js';

const isCurrencyValidator = /* @__PURE__ */ fromModule(isCurrencyValidatorModule);

/**
 * The options of `isCurrency` and `@IsCurrency()`.
 */
export interface IsCurrencyOptions {
  /**
   * The symbol of the currency. `$` by default.
   */
  symbol?: string;

  /**
   * Whether the symbol must be there. False by default.
   */
  require_symbol?: boolean;

  /**
   * Whether the symbol comes after the digits, as in `1€`. False by default.
   */
  symbol_after_digits?: boolean;

  /**
   * Whether a space may come between the symbol and the digits, as in `$ 1`. False by default.
   */
  allow_space_after_symbol?: boolean;

  /**
   * Whether a space may come between the digits and the symbol, as in `1 €`. False by default. It has no effect with
   * `allow_space_after_symbol` or `allow_negative_sign_placeholder`.
   */
  allow_space_after_digits?: boolean;

  /**
   * Whether negative amounts pass, as in `-$1`. True by default.
   */
  allow_negatives?: boolean;

  /**
   * Whether parentheses mark the negative amounts, as in `($1)`, instead of the minus sign. False by default.
   */
  parens_for_negatives?: boolean;

  /**
   * Whether the minus sign comes between the symbol and the digits, as in `$-1`. False by default.
   */
  negative_sign_before_digits?: boolean;

  /**
   * Whether the minus sign comes after the digits, as in `$1-`, whatever `negative_sign_before_digits` says. False by
   * default.
   */
  negative_sign_after_digits?: boolean;

  /**
   * Whether a space may take the place of the minus sign of `negative_sign_before_digits`, as in `R 123` next to
   * `R-123`. False by default.
   */
  allow_negative_sign_placeholder?: boolean;

  /**
   * What may separate the thousands. `,` by default.
   */
  thousands_separator?: string;

  /**
   * What separates the decimals. `.` by default.
   */
  decimal_separator?: string;

  /**
   * Whether decimals pass. True by default.
   */
  allow_decimal?: boolean;

  /**
   * Whether the decimals must be there, whatever `allow_decimal` says. False by default.
   */
  require_decimal?: boolean;

  /**
   * How many decimals pass, as the list of the numbers allowed: `[1, 2, 3]` for one to three. `[2]` by default.
   */
  digits_after_decimal?: number[];
}

/**
 * The name of the rule of `@IsCurrency()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_CURRENCY = 'isCurrency';

/**
 * Checks if the string is a valid currency amount.
 * If given value is not a string, then it returns false.
 */
export function isCurrency(value: unknown, options?: IsCurrencyOptions): boolean {
  return typeof value === 'string' && isCurrencyValidator(value, options);
}

/**
 * Checks if the string is a valid currency amount.
 * If given value is not a string, then it returns false.
 */
export function IsCurrency(options?: IsCurrencyOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsCurrency()',
    {
      name: IS_CURRENCY,
      constraints: [options],
      validator: {
        validate: (value): boolean => isCurrency(value, options),
        defaultMessage: () => '$property must be a currency',
      },
    },
    validationOptions,
  );
}
