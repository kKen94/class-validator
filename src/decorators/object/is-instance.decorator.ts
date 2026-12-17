import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsInstance()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_INSTANCE = 'isInstance';

/**
 * Checks if the value is an instance of the specified object.
 */
export function isInstance(object: unknown, targetTypeConstructor: AnyClass): boolean {
  // A class imported in a cycle can still be undefined when its decorator runs, and instanceof would throw on it.
  return typeof targetTypeConstructor === 'function' && object instanceof targetTypeConstructor;
}

/**
 * Checks if the value is an instance of the specified object.
 */
export function IsInstance(targetType: AnyClass, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsInstance()',
    {
      name: IS_INSTANCE,
      constraints: [targetType],
      validator: {
        validate: (value): boolean => isInstance(value, targetType),
        defaultMessage: buildMessage((eachPrefix, args) => {
          // The class as the decorator got it, which a cycle of imports can leave undefined.
          const [target] = args.constraints as [AnyClass | undefined];
          return target
            ? eachPrefix + `$property must be an instance of ${target.name}`
            : eachPrefix + `${IS_INSTANCE} decorator expects and object as value, but got falsy value.`;
        }, validationOptions),
      },
    },
    validationOptions,
  );
}
