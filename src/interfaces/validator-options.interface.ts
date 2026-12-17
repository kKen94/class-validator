import type { MessageArguments } from './message-arguments.interface.js';

/**
 * Options passed to validator during validation.
 */
export interface ValidatorOptions {
  /**
   * If set to true then validator will skip validation of all properties that are undefined in the validating object.
   */
  skipUndefinedProperties?: boolean;

  /**
   * If set to true then validator will skip validation of all properties that are null in the validating object.
   */
  skipNullProperties?: boolean;

  /**
   * If set to true then validator will skip validation of all properties that are null or undefined in the validating object.
   */
  skipMissingProperties?: boolean;

  /**
   * If set to true validator will strip validated object of any properties that do not have any decorators. With
   * groups, it also strips the properties whose decorators all belong to other groups. `@Allow`, `@IsOptional`,
   * `@IsNullable`, `@IsUndefinable`, `@ValidateIf`, `@ValidateNested` and `@ValidatePromise` without groups of their own
   * apply to every group, so they keep their property whatever the groups.
   *
   * Tip: if no other decorator is suitable for your property use the `@Allow` decorator.
   */
  whitelist?: boolean;

  /**
   * If set to true, instead of stripping non-whitelisted properties validator will throw an error
   */
  forbidNonWhitelisted?: boolean;

  /**
   * Groups to be used during validation of the object.
   */
  groups?: string[];

  /**
   * With groups, also applies the rules that have no groups, as if they had `always: true`. A rule with groups still
   * applies only to its groups, unless it has `always: true` itself, and a rule with `always: false` stays out: the
   * `always` option of a decorator wins.
   */
  always?: boolean;

  /**
   * If [groups]{@link ValidatorOptions#groups} is not given or is empty,
   * ignore decorators with at least one group.
   */
  strictGroups?: boolean;

  /**
   * If set to true, the validation will not use default messages: a failure whose decorator gives no message, and that
   * the `messages` option does not name, gets an empty one.
   */
  dismissDefaultMessages?: boolean;

  /**
   * The message of each failure whose decorator gives none, for translations or a house style: it returns a template,
   * with the tokens of messages such as `$property`, or undefined for the default message. It receives the failure:
   * the key of its rule, its default message and the arguments of its rule. It runs once for each failure, when the
   * failure is recorded, so that it can pick the language of the current request; what it throws rejects the
   * validation, or is thrown by `validateSync`.
   */
  messages?: (failure: MessageArguments) => string | undefined;

  /**
   * ValidationError special options.
   */
  validationError?: {
    /**
     * Indicates if target should be exposed in ValidationError. Defaults to false: the target repeats the whole object
     * in every error, its secrets included, and makes the errors large to serialize.
     */
    target?: boolean;

    /**
     * Indicates if validated value should be exposed in ValidationError. Defaults to true.
     */
    value?: boolean;
  };

  /**
   * Fails validation for values unknown to class-validator: null, undefined, primitives, and objects whose class and
   * ancestors have no rules at all. A class whose rules all belong to other groups is known. Defaults to true.
   *
   * For instance, since a plain empty object has no annotations used for validation:
   * - `validate({})` // fails.
   * - `validate({}, { forbidUnknownValues: true })` // fails.
   * - `validate({}, { forbidUnknownValues: false })` // passes.
   * - `validate(new SomeAnnotatedEmptyClass(), { forbidUnknownValues: true })` // passes.
   */
  forbidUnknownValues?: boolean;

  /**
   * When set to true, validation of the given property will stop after encountering the first error. The rules of a
   * property run in the order they are written, and an asynchronous rule is awaited before the next one starts, so
   * that no rule runs after one that failed. Defaults to false.
   */
  stopAtFirstError?: boolean;

  /**
   * The deepest nesting that validation walks. Each object whose properties it validates, and each array, `Set` and
   * `Map` whose items it validates through `@ValidateNested`, is a level, the object given to it included. A deeper
   * value makes it throw, or reject with, a `ValidationDepthExceededError` instead of overflowing the stack. A
   * positive integer, or `Infinity` for no limit; any other value throws a `RangeError`. Defaults to 64.
   */
  maxDepth?: number;
}
