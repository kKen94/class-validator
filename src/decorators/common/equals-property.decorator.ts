import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from './validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@EqualsProperty()`: the key of its failures in `ValidationError.constraints`.
 */
export const EQUALS_PROPERTY = 'equalsProperty';

/**
 * Checks that the value equals, with `===`, the value of another property of the same object, such as a password
 * confirmation. Like `@Equals()`, it never matches two distinct Date instances or NaN; two undefined values match, so
 * that the other property needs rules of its own. The message names the other property, as `$constraint1`, never its
 * value. With `each`, each item is compared with the value of the other property.
 *
 * @param property - The name of the other property.
 */
export function EqualsProperty(property: string, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@EqualsProperty()',
    {
      name: EQUALS_PROPERTY,
      constraints: [property],
      validator: {
        validate: (value, args): boolean => value === (args.object as Record<string, unknown>)[property],
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must match $constraint1', validationOptions),
      },
    },
    validationOptions,
  );
}
