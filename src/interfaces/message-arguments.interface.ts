import type { ValidationArguments } from './validation-arguments.interface.js';

/**
 * What a function of the `messages` option receives about a failure: the arguments of its rule, and what names the
 * rule and its default message.
 */
export interface MessageArguments<T extends object = object, C = unknown> extends ValidationArguments<T, C> {
  /**
   * The key of the failure in `constraints`: the name of the rule, such as `isEmail` or the name of a rule of
   * `@ValidateObject()`, or `whitelistValidation`, `unknownValue`, `nestedValidation`, `isArray` or `isObject` for a
   * failure that the validation reports itself.
   */
  readonly rule: string;

  /**
   * The default message of the rule, as a template whose tokens, such as `$property`, are not replaced yet; empty when
   * the rule has none.
   */
  readonly defaultMessage: string;
}
