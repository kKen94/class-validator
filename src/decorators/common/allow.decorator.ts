import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ConditionOptions } from '../../interfaces/validation-options.interface.js';

/**
 * Marks a property as allowed, without validating it, so that the whitelist option keeps it.
 */
export function Allow(validationOptions?: Omit<ConditionOptions, 'each'>): MemberDecorator {
  return propertyDecorator('@Allow()', () => ({ type: ValidationTypes.WHITELIST, validationOptions }));
}
