import { ValidationTypes } from '../../constants/validation-types.constant.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import { IS_TUPLE, type RuleList, rulesOfLists } from '../../metadata/rule-lists.js';
import { isTupleOf } from '../../utils/collection-items.util.js';
import { propertyDecorator } from '../../utils/decorator.util.js';

export { IS_TUPLE } from '../../metadata/rule-lists.js';

/**
 * Checks that the value is an array whose items follow the rules of their positions, each a decorator or a list of
 * decorators. With `each`, each item of the value is such an array.
 *
 * ```typescript
 * class Track {
 *   @IsTuple([IsLatitude(), IsLongitude(), [IsOptional(), IsNumber()]])
 *   start!: [latitude: number, longitude: number, altitude?: number];
 * }
 * ```
 *
 * An array with more items than there are positions fails with the key `isTuple`, and so does any other value. A missing
 * item is validated as `undefined`, so a position may be left out when it has `IsOptional()` or `IsUndefinable()`. The
 * errors of the items are the children of the error of the value.
 *
 * @param positions - The rules of each position, such as `IsString()` or a list of them.
 */
export function IsTuple(positions: readonly RuleList[], validationOptions?: ValidationOptions): MemberDecorator {
  const rules = rulesOfLists('@IsTuple()', positions);
  return propertyDecorator('@IsTuple()', () => ({
    type: ValidationTypes.CUSTOM_VALIDATION,
    name: IS_TUPLE,
    constraints: [rules.length],
    validator: {
      validate: (value): boolean => isTupleOf(value, rules.length),
      defaultMessage: () => '$property must be an array of at most $constraint1 elements',
    },
    rules,
    validationOptions,
  }));
}
