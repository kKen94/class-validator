import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { checkCondition, propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationCondition, ValidationOptions } from '../../interfaces/validation-options.interface.js';

/**
 * Ignores the other rules of a property when the condition returns false. The property stays in the object, whatever its
 * value: `@AllowIf()` also tells the whitelist that the object may not have it. With `each`, the condition is asked for
 * each item, and ignores the rules with the same `each` for the items it returns false for.
 *
 * @param condition - Receives the object being validated, the value of the property, or the item, and the arguments
 *   that a validator would receive. It may declare the types of the first two, as in `(post: Post) => post.published`.
 *   A condition that returns a promise throws a `TypeError`.
 */
export function ValidateIf(condition: ValidationCondition, validationOptions?: ValidationOptions): MemberDecorator {
  checkCondition('@ValidateIf()', condition);
  return propertyDecorator('@ValidateIf()', () => ({
    type: ValidationTypes.CONDITIONAL_VALIDATION,
    constraints: [condition],
    validationOptions,
  }));
}
