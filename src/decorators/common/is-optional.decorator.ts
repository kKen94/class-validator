import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import { isOptionalEntry } from '../../metadata/condition-entries.js';

export { IS_OPTIONAL } from '../../metadata/condition-entries.js';

/**
 * Checks if value is missing and if so, ignores all validators. It reads the property itself, so a promise of null or
 * undefined under `@ValidatePromise()` does not skip the rules; `@IsNullable` and `@IsUndefinable` read the value that
 * the promise resolves to.
 */
export function IsOptional(validationOptions?: ValidationOptions): MemberDecorator {
  return propertyDecorator('@IsOptional()', propertyName => isOptionalEntry(propertyName, validationOptions));
}
