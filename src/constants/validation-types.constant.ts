/**
 * The kinds of validation rules. The executor treats each kind its own way; every decorator built on `ValidateBy` or
 * `registerDecorator` is a custom validation.
 */
export const ValidationTypes = {
  CUSTOM_VALIDATION: 'customValidation',
  NESTED_VALIDATION: 'nestedValidation',
  PROMISE_VALIDATION: 'promiseValidation',
  CONDITIONAL_VALIDATION: 'conditionalValidation',
  WHITELIST: 'whitelistValidation',
  IS_DEFINED: 'isDefined',
} as const;

export type ValidationTypes = (typeof ValidationTypes)[keyof typeof ValidationTypes];
