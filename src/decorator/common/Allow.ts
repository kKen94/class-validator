import { ValidationTypes } from '../../validation/ValidationTypes.js';
import { propertyDecorator } from '../decorator-helpers.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import type { ValidationOptions } from '../ValidationOptions.js';

/**
 * Marks a property as allowed, without validating it, so that the whitelist option keeps it.
 */
export function Allow(validationOptions?: ValidationOptions): MemberDecorator {
  return propertyDecorator('@Allow()', () => ({ type: ValidationTypes.WHITELIST, validationOptions }));
}
