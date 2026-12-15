import { ValidationTypes } from '../../validation/ValidationTypes.js';
import { propertyDecorator } from '../decorator-helpers.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import type { ValidationOptions } from '../ValidationOptions.js';

/**
 * Resolve promise before validation
 */
export function ValidatePromise(validationOptions?: ValidationOptions): MemberDecorator {
  return propertyDecorator('@ValidatePromise()', () => ({
    type: ValidationTypes.PROMISE_VALIDATION,
    validationOptions,
  }));
}
