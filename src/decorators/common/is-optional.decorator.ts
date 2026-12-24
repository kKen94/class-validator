import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ConditionOptions } from '../../interfaces/validation-options.interface.js';
import { isOptionalEntry } from '../../metadata/condition-entries.js';

export { IS_OPTIONAL } from '../../metadata/condition-entries.js';

/**
 * Ignores the other validators of the property when its value is null or undefined, as when it is missing:
 * `@IsNullable` accepts only null, `@IsUndefinable` only undefined. Under `@ValidatePromise()`, all three read the value
 * that the promise resolves to. With `each`, all three are about the items: the list is still required.
 */
export function IsOptional(validationOptions?: ConditionOptions): MemberDecorator {
  return propertyDecorator('@IsOptional()', propertyName => isOptionalEntry(propertyName, validationOptions));
}
