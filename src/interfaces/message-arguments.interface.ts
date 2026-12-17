import type { ValidationArguments } from './validation-arguments.interface.js';

/**
 * What a function of the `messages` option receives about a failure: the arguments of its rule, and what names the
 * rule and its default message.
 */
export interface MessageArguments extends ValidationArguments {
  /**
   * The key of the failure in `constraints`: the name of the rule, such as `isEmail`, `whitelistValidation`,
   * `unknownValue`, `nestedValidation` or the name of a rule of `@ValidateObject()`.
   */
  readonly rule: string;

  /**
   * The default message of the rule, as a template whose tokens, such as `$property`, are not replaced yet; empty when
   * the rule has none.
   */
  readonly defaultMessage: string;

  /**
   * Whether the rule checks each item of a collection, with the `each` option.
   */
  readonly each: boolean;
}
