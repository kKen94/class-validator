import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { checkCondition, propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ConditionOptions, ValidationCondition } from '../../interfaces/validation-options.interface.js';
import { ALLOW_IF } from '../../metadata/condition-entries.js';

export { ALLOW_IF } from '../../metadata/condition-entries.js';

/**
 * Allows the property only when the condition returns true. When it returns false, the `whitelist` option removes the
 * property, or reports it with `forbidNonWhitelisted`, as it does for a property that the class does not know, and the
 * other rules of the property do not run. Without the whitelist the property stays, unchecked, as with `@ValidateIf()`.
 *
 * ```typescript
 * class Account {
 *   @IsIn(['user', 'admin']) role!: string;
 *
 *   @AllowIf((account: Account) => account.role === 'admin')
 *   @IsString({ each: true })
 *   permissions!: string[];
 * }
 * ```
 *
 * The condition reads what the client sent, so what it reads needs rules of its own, as `role` has. The conditions of
 * the ancestors hold too, unless the class has an `@AllowIf()` of its own on the property. Of several, all must be true.
 *
 * @param condition - Receives the object that holds the property and its value, and may declare their types.
 */
export function AllowIf(
  condition: ValidationCondition,
  validationOptions?: Omit<ConditionOptions, 'each'>,
): MemberDecorator {
  checkCondition('@AllowIf()', condition);
  return propertyDecorator('@AllowIf()', () => ({
    type: ValidationTypes.CONDITIONAL_VALIDATION,
    name: ALLOW_IF,
    constraints: [condition],
    // Of the other options, which only JavaScript can give, `each` would make this a rule of the items, never asked.
    validationOptions: { groups: validationOptions?.groups, always: validationOptions?.always },
  }));
}
