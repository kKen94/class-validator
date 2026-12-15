import { ValidationTypes } from '../../validation/ValidationTypes.js';
import { propertyDecorator } from '../decorator-helpers.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import type { ValidationOptions } from '../ValidationOptions.js';

export const IS_OPTIONAL = 'isOptional';

/**
 * Checks if value is missing and if so, ignores all validators.
 */
export function IsOptional(validationOptions?: ValidationOptions): MemberDecorator {
  return propertyDecorator('@IsOptional()', propertyName => ({
    type: ValidationTypes.CONDITIONAL_VALIDATION,
    name: IS_OPTIONAL,
    constraints: [
      (object: Record<string, unknown>): boolean => object[propertyName] !== null && object[propertyName] !== undefined,
    ],
    validationOptions,
  }));
}
