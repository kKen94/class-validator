import type { ClassConstructor } from '../../interfaces/class-constructor.type.js';
import { createConstraintMetadata } from '../../metadata/constraint-metadata.js';
import { assertConstraintClass } from '../../metadata/constraint-class.js';
import { getMetadataStorage } from '../../metadata/metadata-storage.js';
import { ValidationTypes } from '../../constants/validation-types.constant.js';
import type { ValidatorConstraintInterface } from '../../interfaces/validator-constraint.interface.js';
import { isDecoratorContext, propertyDecorator } from '../../utils/decorator.util.js';
import type { ConstraintClassDecorator, MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';

/**
 * Registers a constraint class, for `@Validate`, `ValidateBy` and `registerDecorator`. The name is the key of its
 * errors, the class name by default; an async constraint class is skipped by validateSync.
 */
export function ValidatorConstraint(options?: { name?: string; async?: boolean }): ConstraintClassDecorator {
  return (value: ClassConstructor<ValidatorConstraintInterface>, context?: unknown): void => {
    // Applied to a member, a standard decorator gets the context of the member, and an experimentalDecorators one
    // gets the property key.
    if (
      typeof value !== 'function' ||
      (isDecoratorContext(context) ? context.kind !== 'class' : context !== undefined)
    ) {
      throw new TypeError('@ValidatorConstraint() can decorate classes only.');
    }
    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- an empty name gives the class name too.
    const name = options?.name || value.name;
    getMetadataStorage().addConstraintMetadata(createConstraintMetadata(value, name, options?.async));
  };
}

/**
 * Performs validation based on the given custom validation class.
 * Validation class must be decorated with ValidatorConstraint decorator. When a cycle of imports leaves it undefined,
 * give an arrow function that returns it, which is called when the rule is first used.
 */
export function Validate(
  constraintClass:
    ClassConstructor<ValidatorConstraintInterface> | (() => ClassConstructor<ValidatorConstraintInterface>),
  validationOptions?: ValidationOptions,
): MemberDecorator;
export function Validate(
  constraintClass:
    ClassConstructor<ValidatorConstraintInterface> | (() => ClassConstructor<ValidatorConstraintInterface>),
  constraints?: unknown[],
  validationOptions?: ValidationOptions,
): MemberDecorator;
export function Validate(
  constraintClass:
    ClassConstructor<ValidatorConstraintInterface> | (() => ClassConstructor<ValidatorConstraintInterface>),
  constraintsOrValidationOptions?: unknown[] | ValidationOptions,
  maybeValidationOptions?: ValidationOptions,
): MemberDecorator {
  assertConstraintClass(constraintClass, '@Validate(() => IsUnique)');
  const constraints = Array.isArray(constraintsOrValidationOptions) ? constraintsOrValidationOptions : undefined;
  const validationOptions = Array.isArray(constraintsOrValidationOptions)
    ? maybeValidationOptions
    : constraintsOrValidationOptions;
  return propertyDecorator(`@Validate(${constraintClass.name})`, () => ({
    type: ValidationTypes.CUSTOM_VALIDATION,
    constraintCls: constraintClass,
    constraints,
    validationOptions,
  }));
}
