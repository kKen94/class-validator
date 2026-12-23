import type { AnyClass, ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { ValidationArguments } from '../interfaces/validation-arguments.interface.js';
import type { ValidationTypes } from '../constants/validation-types.constant.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';
import type { ValidationMetadataArgs } from '../interfaces/validation-metadata-args.interface.js';
import type { ValidationCondition } from '../interfaces/validation-options.interface.js';

/**
 * A validation rule of a property, as a decorator, `ValidateBy` or `registerDecorator` added it, or of a whole object,
 * as `@ValidateObject()` added it. Rules are plain data, which every copy of the library loaded in one process shares.
 */
export interface ValidationMetadata {
  /**
   * Validation type.
   */
  type: ValidationTypes;

  /**
   * Validator name.
   */
  name?: string;

  /**
   * The class whose instances are validated.
   */
  target: AnyClass;

  /**
   * Property of the object to be validated; empty for a rule of the whole object.
   */
  propertyName: string;

  /**
   * Constraint class that performs validation, through an instance that the user's container may give, or an arrow
   * function that returns the class, as the decorator got it. Used only for custom validations.
   */
  constraintCls?:
    ClassConstructor<ValidatorConstraintInterface> | (() => ClassConstructor<ValidatorConstraintInterface>);

  /**
   * Validator object that performs validation, such as those of the built-in decorators. The executor calls it
   * directly: nothing can be injected into it. Used only for custom validations.
   */
  validator?: ValidatorConstraintInterface;

  /**
   * Whether the validator object is one of this package, which answers at once and calls no code of the application, as
   * a schema needs to try the default of a property.
   */
  builtIn?: boolean;

  /**
   * Whether the validator object returns promises, so that validateSync skips it. A constraint class declares it in
   * `@ValidatorConstraint` instead.
   */
  async: boolean;

  /**
   * Array of constraints of this validation. Empty when the decorator has none, as ValidationArguments promises an
   * array to validators and messages. The array of `@IsEnum()` and `@IsInstance()` with an arrow function has getters,
   * which call it when they are first read: copy the reference, not the items.
   */
  constraints: unknown[];

  /**
   * Validation message to be shown in the case of error.
   */
  message?: string | ((args: ValidationArguments) => string);

  /**
   * Validation groups used for this validation.
   */
  groups: string[];

  /**
   * Indicates if validation must be performed always, no matter of validation groups used.
   */
  always?: boolean;

  /**
   * Whether the rule is about the items of the value: with `true` those of an array, a Set or a Map, and with `'record'`
   * the values of a record.
   */
  each: boolean | 'record';

  /**
   * The data that the error of the rule holds when it fails: the `context` option.
   */
  context?: unknown;

  /**
   * The condition of the rule: it applies only when the condition returns true.
   */
  validateIf?: ValidationCondition;

  /**
   * The lists of rules that a rule is made of: the alternatives of `@AnyOf()`, the positions of `@IsTuple()`, or the
   * one list of `@ValidateEach()`. They have the class, the property and the groups of the rule itself.
   */
  rules?: readonly (readonly ValidationMetadata[])[];

  /**
   * The `whitelist` option of `@ValidateNested()`: with false, the object keeps the properties that its class does not
   * know.
   */
  whitelist?: boolean;

  /**
   * The properties that a rule of the whole object reads: it runs once none of them failed. Undefined for every
   * property of the object.
   */
  properties?: readonly string[];

  /**
   * The property whose error reports a failure of a rule of the whole object; undefined for the object itself.
   */
  errorProperty?: string;
}

/**
 * The rules of the lists of a rule as rules of its property, whose errors and schemas name it. They apply whenever that
 * rule does, so they have its groups.
 */
function listedRules(
  lists: ValidationMetadata['rules'],
  owner: Pick<ValidationMetadata, 'target' | 'propertyName' | 'groups' | 'always'>,
): ValidationMetadata['rules'] {
  return lists?.map(list => list.map(rule => ({ ...rule, ...owner, rules: listedRules(rule.rules, owner) })));
}

/**
 * The rule that the arguments describe, with the defaults of what they leave out: no constraints, no groups and no
 * `each`.
 */
export function createValidationMetadata(args: ValidationMetadataArgs): ValidationMetadata {
  const { target, propertyName, validationOptions: options } = args;
  const groups = options?.groups ?? [];
  const always = options?.always;
  return {
    type: args.type,
    name: args.name,
    target,
    propertyName,
    constraintCls: args.constraintCls,
    validator: args.validator,
    builtIn: args.builtIn,
    async: args.async ?? false,
    constraints: args.constraints ?? [],
    message: options?.message,
    groups,
    always,
    each: options?.each ?? false,
    context: options?.context,
    validateIf: options?.validateIf,
    rules: listedRules(args.rules, { target, propertyName, groups, always }),
    whitelist: args.whitelist,
    properties: args.properties,
    errorProperty: args.errorProperty,
  };
}
