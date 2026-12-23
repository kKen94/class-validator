import type { AnyClass } from '../interfaces/class-constructor.type.js';
import type { ValidateByOptions } from '../decorators/common/validate-by.decorator.js';
import type { ValidationOptions } from '../interfaces/validation-options.interface.js';
import { assertConstraintClass } from './constraint-class.js';
import { getMetadataStorage } from './metadata-storage.js';
import { createValidationMetadata } from './validation-metadata.js';
import type { ValidationMetadataArgs } from '../interfaces/validation-metadata-args.interface.js';
import { ValidationTypes } from '../constants/validation-types.constant.js';

/**
 * The rule that registerDecorator adds, and the class and the property it applies to.
 */
export interface ValidationDecoratorOptions extends ValidateByOptions {
  /**
   * The class whose instances get the rule. Decorators written for experimentalDecorators pass `object.constructor`,
   * which TypeScript types as Function.
   */
  // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type -- object.constructor is typed Function.
  target: Function;

  /**
   * The property that gets the rule.
   */
  propertyName: string;

  /**
   * The options of the rule, such as its message and its groups.
   */
  options?: ValidationOptions;
}

/**
 * Adds a rule to a property of a class, without a decorator: for the classes that cannot be decorated, and for the
 * custom decorators written for `experimentalDecorators`, which receive the class. Custom decorators built on
 * `ValidateBy` work with standard decorators too.
 */
export function registerDecorator(options: ValidationDecoratorOptions): void {
  getMetadataStorage().addValidationMetadata(
    createValidationMetadata({
      ...customValidationArgs(options, options.options),
      target: options.target as AnyClass,
      propertyName: options.propertyName,
    }),
  );
}

/**
 * The metadata of a rule that a validator performs, without its class and property. ValidateBy, registerDecorator and
 * IsDefined share it; IsDefined gives the rule a type of its own.
 */
export function customValidationArgs(
  options: ValidateByOptions,
  validationOptions: ValidationOptions | undefined,
): Omit<ValidationMetadataArgs, 'target' | 'propertyName'> {
  const { validator } = options;
  const args = {
    type: ValidationTypes.CUSTOM_VALIDATION,
    name: options.name,
    validationOptions,
    constraints: options.constraints,
  };
  // A validator object goes on the rule as it is: nothing can be injected into it, so the container is never asked.
  if (typeof validator === 'object') return { ...args, validator, async: options.async };
  assertConstraintClass(validator, '{ validator: () => IsUnique }');
  return { ...args, constraintCls: validator };
}
