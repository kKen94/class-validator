import { ValidationTypes } from '../../validation/ValidationTypes.js';
import { propertyDecorator } from '../decorator-helpers.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import type { ValidationOptions } from '../ValidationOptions.js';

/**
 * Objects / object arrays marked with this decorator will also be validated.
 */
export function ValidateNested(validationOptions?: ValidationOptions): MemberDecorator {
  const opts: ValidationOptions = { ...validationOptions };
  const eachPrefix = opts.each ? 'each value in ' : '';
  // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- an empty message gives the default too.
  opts.message = opts.message || eachPrefix + 'nested property $property must be either object or array';

  return propertyDecorator('@ValidateNested()', () => ({
    type: ValidationTypes.NESTED_VALIDATION,
    validationOptions: opts,
  }));
}
