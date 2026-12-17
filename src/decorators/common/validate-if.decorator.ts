import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationCondition, ValidationOptions } from '../../interfaces/validation-options.interface.js';

/**
 * Ignores the other validators on a property when the provided condition function returns false. The condition
 * receives the object being validated and the value of the property, and may declare their types, as in
 * `(post: Post) => post.published`.
 */
export function ValidateIf(condition: ValidationCondition, validationOptions?: ValidationOptions): MemberDecorator {
  return propertyDecorator('@ValidateIf()', () => ({
    type: ValidationTypes.CONDITIONAL_VALIDATION,
    constraints: [condition],
    validationOptions,
  }));
}
