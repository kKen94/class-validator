import type { AnyClass } from './class-constructor.type.js';
import type { MessageArguments } from './message-arguments.interface.js';

/**
 * The function of the `messages` option. It may declare the type of the context, as in
 * `(failure: MessageArguments<object, RequestContext>) => translate(failure.rule, failure.context.language)`, since the
 * type is that of a method.
 */
export type MessagesFunction = {
  /** Returns the template of the message of a failure, or undefined for the default message. */
  messages(failure: MessageArguments): string | undefined;
}['messages'];

/**
 * Options passed to validator during validation.
 */
export interface ValidatorOptions {
  /**
   * What the application knows that the rules may need, such as the user of the request, a transaction or a language.
   * Every validator, condition and message function receives it, as it is, as `args.context`. It is not the `context`
   * option of a decorator, and never goes into the errors.
   */
  context?: unknown;

  /**
   * The properties whose rules run, by their names in the class. A list is about the object given to the validation:
   * the objects nested in the properties that it names are validated whole, and the rules of `@ValidateObject()` run
   * when they list properties that are all asked for. A function is asked about the properties with rules of every
   * object, and a rule of `@ValidateObject()` that lists none runs too. The whitelist leaves a property that is not
   * asked for alone, and treats the properties without rules as always.
   */
  properties?: readonly string[] | ((property: string, target: AnyClass, object: object) => boolean);

  /**
   * The keys that lead to a property for whoever sent the object, the outermost first: `['first_name']`, or
   * `['address', 'street']` for a value taken from a nested object. The errors, the messages and the issues of
   * `toStandardSchema()` name the property by them, and by its own name when the list is empty. It is called for the
   * properties that fail, and for those that a message names, with the name of the property in its class, the class of
   * the object that holds it, and that object.
   */
  propertyPath?: (property: string, target: AnyClass, object: object) => readonly string[];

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
   * apply to every group, so they keep their property whatever the groups. It strips a property that `@AllowIf` does not
   * allow, and leaves alone the objects of `@ValidateNested({ whitelist: false })`.
   *
   * Tip: if no other decorator is suitable for your property use the `@Allow` decorator.
   */
  whitelist?: boolean;

  /**
   * With `whitelist`, reports the properties that it would strip as errors, and leaves them in the object. It also
   * reports the keys that `plainToInstance` of class-transformer left out of the instance, such as that of an excluded
   * property. A property that is undefined gives no error: every field of a class can be one of its keys, even when
   * nobody sent it.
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
  messages?: MessagesFunction;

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

    /**
     * Whether the errors hold the values of the constraints of the rules that failed, in `constraintValues`, for the
     * clients that write texts of their own. Defaults to false: they are the values given to the decorators, which may
     * hold a class, a function or a long list.
     */
    constraintValues?: boolean;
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
   * The deepest nesting that validation walks. Each object whose properties it validates, and each array, `Set`, `Map`
   * and record whose items it validates, is a level, the object given to it included. A deeper value makes it throw, or
   * reject with, a `ValidationDepthExceededError` instead of overflowing the stack. A positive integer, or `Infinity`
   * for no limit; any other value throws a `RangeError`. Defaults to 64.
   */
  maxDepth?: number;

  /**
   * After how many failed values the validation looks at no more items of collections, and reports no more unknown
   * properties, so that a value sent to fail everywhere costs little work and gets a short answer. The rules of the
   * other properties still run, but not the rules of `@ValidateObject()` that read a value left unchecked, and the
   * whitelist still strips every unknown property of an object. The asynchronous rules of all the items start before
   * one of them fails: the errors are those of the first items that failed. A positive integer, or `Infinity` for no
   * limit; any other value throws a `RangeError`. Defaults to 1,000.
   */
  maxErrors?: number;
}
