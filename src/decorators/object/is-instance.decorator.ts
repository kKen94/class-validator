import type { AbstractClass, AnyClass, ClosedClass, NotCallable } from '../../interfaces/class-constructor.type.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { checkClass } from '../../utils/check-class.util.js';
import { lazyConstraints, type Refusal } from '../../utils/lazy-value.util.js';

/**
 * The name of the rule of `@IsInstance()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_INSTANCE = 'isInstance';

/** The constraints of `@IsInstance()`: the class. */
function classConstraints(targetType: unknown, refuse: Refusal): [targetType: AnyClass] {
  if (typeof targetType !== 'function') throw refuse('a class', 'TheClass');
  return [targetType as AnyClass];
}

/**
 * Checks that a value is an instance of a class, and tells TypeScript so. Anything but a class throws a `TypeError`.
 */
export function isInstance<C extends ClosedClass>(value: unknown, targetType: NotCallable<C>): value is C['prototype'];
export function isInstance<T>(value: unknown, targetType: AbstractClass<T>): value is T;
export function isInstance(value: unknown, targetType: unknown): boolean {
  return value instanceof checkClass('isInstance', targetType);
}

/**
 * Checks that the value is an instance of a class.
 *
 * @param targetType - The class, whose constructor may be private. When a cycle of imports leaves it undefined, give an
 *   arrow function that returns it, which is called when the rule is first used.
 */
export function IsInstance<C extends ClosedClass>(
  targetType: NotCallable<C>,
  validationOptions?: ValidationOptions,
): MemberDecorator;
export function IsInstance(
  targetType: AnyClass | (() => AnyClass | ClosedClass),
  validationOptions?: ValidationOptions,
): MemberDecorator;
export function IsInstance(targetType: unknown, validationOptions?: ValidationOptions): MemberDecorator {
  const { constraints, read } = lazyConstraints('IsInstance', targetType, 1, classConstraints);
  return namedValidateBy(
    '@IsInstance()',
    {
      name: IS_INSTANCE,
      constraints,
      validator: {
        validate: (value, args): boolean => isInstance(value, read(args)[0]),
        defaultMessage: () => `$property must be an instance of ${constraints[0].name}`,
      },
    },
    validationOptions,
  );
}
