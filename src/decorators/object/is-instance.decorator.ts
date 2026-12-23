import type { AbstractClass, AnyClass } from '../../interfaces/class-constructor.type.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { lazyConstraints, wrongValueError } from '../../utils/lazy-value.util.js';

/**
 * The name of the rule of `@IsInstance()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_INSTANCE = 'isInstance';

/** The constraints of `@IsInstance()`: the class. */
function classConstraints(targetType: unknown): [targetType: AnyClass] {
  if (typeof targetType !== 'function') throw wrongValueError('IsInstance', 'a class', 'TheClass', targetType);
  return [targetType as AnyClass];
}

/**
 * Checks that a value is an instance of a class, and tells TypeScript so.
 */
export function isInstance<T>(value: unknown, targetType: AbstractClass<T>): value is T {
  return value instanceof targetType;
}

/**
 * Checks that the value is an instance of a class.
 *
 * @param targetType - The class. When a cycle of imports leaves it undefined, give an arrow function that returns it,
 *   which is called when the rule is first used.
 */
export function IsInstance(
  targetType: AnyClass | (() => AnyClass),
  validationOptions?: ValidationOptions,
): MemberDecorator {
  const constraints = lazyConstraints(targetType, 1, classConstraints);
  return namedValidateBy(
    '@IsInstance()',
    {
      name: IS_INSTANCE,
      constraints,
      validator: {
        validate: (value): boolean => isInstance(value, constraints[0]),
        defaultMessage: () => `$property must be an instance of ${constraints[0].name}`,
      },
    },
    validationOptions,
  );
}
