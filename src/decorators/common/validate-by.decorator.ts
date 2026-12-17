import type { ClassConstructor } from '../../interfaces/class-constructor.type.js';
import type { ValidationArguments } from '../../interfaces/validation-arguments.interface.js';
import type { ValidatorConstraintInterface } from '../../interfaces/validator-constraint.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';

/**
 * The rule that a decorator built on `ValidateBy` adds to the property it decorates.
 */
export interface ValidateByOptions {
  /**
   * The name of the rule. For a validator object it is the key of the rule's errors in `ValidationError.constraints`;
   * without a name the key is `customValidation`. A constraint class names its errors in `@ValidatorConstraint`.
   */
  name?: string;

  /**
   * The constraints of the rule, which the validator and the messages read from the validation arguments.
   */
  constraints?: unknown[];

  /**
   * What validates the value: an object with a validate method, or a class decorated with `@ValidatorConstraint`,
   * whose instance a container can give.
   */
  validator: ValidatorConstraintInterface | ClassConstructor<ValidatorConstraintInterface>;

  /**
   * Whether the validator object returns promises, so that validateSync skips it. A constraint class declares it in
   * `@ValidatorConstraint`.
   */
  async?: boolean;
}

/**
 * Builds the default message of a rule, as the built-in decorators do: `impl` receives `'each value in '` when the
 * rule has the `each` option, and an empty string otherwise, with the arguments of the failure, and returns the
 * template, whose tokens such as `$property` the validation then replaces.
 *
 * ```typescript
 * defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be a multiple of $constraint1', options);
 * ```
 */
export function buildMessage(
  impl: (eachPrefix: string, args: ValidationArguments) => string,
  validationOptions?: ValidationOptions,
): (validationArguments: ValidationArguments) => string {
  return (validationArguments: ValidationArguments): string => {
    const eachPrefix = validationOptions?.each ? 'each value in ' : '';
    return impl(eachPrefix, validationArguments);
  };
}

/**
 * Adds a rule to the decorated property. Custom decorators built on it work with standard decorators and with
 * `experimentalDecorators`, as the built-in decorators do; `registerDecorator` adds the same rule to a class without
 * decorating it.
 *
 * ```typescript
 * function IsMultipleOf(divisor: number, validationOptions?: ValidationOptions): MemberDecorator {
 *   return ValidateBy(
 *     {
 *       name: 'isMultipleOf',
 *       constraints: [divisor],
 *       validator: {
 *         validate: (value, args) => typeof value === 'number' && value % Number(args.constraints[0]) === 0,
 *         defaultMessage: () => '$property must be a multiple of $constraint1',
 *       },
 *     },
 *     validationOptions
 *   );
 * }
 * ```
 */
export function ValidateBy(options: ValidateByOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(`@ValidateBy(${options.name ?? ''})`, options, validationOptions);
}
