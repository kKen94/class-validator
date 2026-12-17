import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import { isUndefinableEntry } from '../../metadata/condition-entries.js';

export { IS_UNDEFINABLE } from '../../metadata/condition-entries.js';

/**
 * Ignores the other validators of the property when its value is undefined, as when it is missing. A null value is
 * still validated: `@IsOptional` accepts both null and undefined, `@IsNullable` only null.
 */
export function IsUndefinable(validationOptions?: ValidationOptions): MemberDecorator {
  return propertyDecorator('@IsUndefinable()', propertyName => isUndefinableEntry(propertyName, validationOptions));
}
