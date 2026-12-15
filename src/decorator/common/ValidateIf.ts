import { ValidationTypes } from '../../validation/ValidationTypes.js';
import { propertyDecorator } from '../decorator-helpers.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import type { ValidationOptions } from '../ValidationOptions.js';

/**
 * Ignores the other validators on a property when the provided condition function returns false.
 */
export function ValidateIf(
  condition: (object: any, value: any) => boolean,
  validationOptions?: ValidationOptions
): MemberDecorator {
  return propertyDecorator('@ValidateIf()', () => ({
    type: ValidationTypes.CONDITIONAL_VALIDATION,
    constraints: [condition],
    validationOptions,
  }));
}
