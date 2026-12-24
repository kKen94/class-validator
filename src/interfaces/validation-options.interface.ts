import type { ValidationArguments } from './validation-arguments.interface.js';

/**
 * A condition of `@ValidateIf()`, of `@AllowIf()` or of the `validateIf` option: a function of the object being
 * validated, of the value of the property and of the arguments that a validator would receive, such as the `root` and
 * the `context`. The rules apply only when it returns true. Without types of their own, its parameters are an `object`,
 * an `unknown` value and `ValidationArguments`; a condition may declare the class of the object and the type of the
 * value, as in `(post: Post) => post.published`, since the type is that of a method, whose parameters TypeScript
 * compares both ways. It must answer at once: a promise throws a `TypeError`.
 */
export type ValidationCondition = {
  /** Returns true when the rules apply to the value of the property of the object. */
  condition(object: object, value: unknown, args: ValidationArguments): boolean;
}['condition'];

/**
 * A message function: it receives the arguments that a validator would, and returns a template. It may declare the types
 * of the object and of the context, as in `(args: ValidationArguments<Task, RequestContext>) => args.context.language`,
 * since the type is that of a method, as the one of a {@link ValidationCondition}.
 */
export type MessageFunction = {
  /** Returns the message, which can hold tokens such as `$property`. */
  message(args: ValidationArguments): string;
}['message'];

/**
 * Options used to pass to validation decorators.
 */
export interface ValidationOptions {
  /**
   * Whether the rule is about the items of the value rather than the value itself: with `true` the value must be an
   * array, a Set or a Map, and with `'record'` a record, which is a plain object: one whose prototype is
   * `Object.prototype` or null.
   */
  each?: boolean | 'record';

  /**
   * Error message to be used on validation fail.
   * Message can be either string or a function that returns a string.
   */
  message?: string | MessageFunction;

  /**
   * Validation groups used for this validation.
   */
  groups?: string[];

  /**
   * Indicates if validation must be performed always, no matter of validation groups used.
   */
  always?: boolean;

  /**
   * Data that the error of the rule holds when the rule fails, as it is, under the key of the rule in
   * `ValidationError.contexts`, such as an error code for an API. Undefined gives none. When two rules with one key
   * fail, their contexts merge if both are plain objects, the later one winning; otherwise the later one replaces the
   * earlier.
   */
  context?: unknown;

  /**
   * A condition of the rule: the rule applies only when it returns true. With `each` it is asked once, about the
   * collection.
   */
  validateIf?: ValidationCondition;
}

/**
 * The options of the decorators that check nothing themselves, `@IsOptional()`, `@IsNullable()`, `@IsUndefinable()`,
 * `@ValidateIf()` and `@ValidatePromise()`: whether they are about the value or its items, and their groups. They never
 * fail, so that they have no `message` nor `context`.
 */
export type ConditionOptions = Pick<ValidationOptions, 'each' | 'groups' | 'always'>;
