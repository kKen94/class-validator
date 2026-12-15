import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';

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
