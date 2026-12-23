import { ValidationTypes } from '../../constants/validation-types.constant.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import { type RuleList, rulesOfList, VALIDATE_EACH } from '../../metadata/rule-lists.js';
import { propertyDecorator } from '../../utils/decorator.util.js';

export { VALIDATE_EACH } from '../../metadata/rule-lists.js';

/**
 * The options of `@ValidateEach()`, which fails only through the rules that it gives to the items.
 */
export interface ValidateEachOptions extends Pick<ValidationOptions, 'groups' | 'always' | 'validateIf'> {
  /**
   * `'record'` for the values of a record, which is a plain object. By default the rules are about the items of an
   * array, a Set or a Map.
   */
  each?: 'record';
}

/**
 * Gives a list of rules to each item of an array, a Set or a Map, or to each value of a record. It says for a list what
 * `each` says for one rule, and what `each` cannot say: the rules of the list that have `each` are about the items of
 * the item.
 *
 * ```typescript
 * class Report {
 *   @ValidateEach([IsArray(), IsNumber({}, { each: true })])
 *   matrix!: number[][];
 *
 *   @ValidateEach([IsArray(), IsString({ each: true })], { each: 'record' })
 *   headers!: Record<string, string[]>;
 * }
 * ```
 *
 * The errors are those of the rules, at the place of the value that fails, such as `matrix[1][0]`. A list can hold
 * another `ValidateEach()`, for one more level.
 *
 * @param rules - The decorator, called, such as `IsString()`, or the list of them.
 */
export function ValidateEach(rules: RuleList, validationOptions?: ValidateEachOptions): MemberDecorator {
  const lists = [rulesOfList('@ValidateEach()', rules)];
  return propertyDecorator('@ValidateEach()', () => ({
    type: ValidationTypes.CUSTOM_VALIDATION,
    name: VALIDATE_EACH,
    rules: lists,
    validationOptions: { ...validationOptions, each: validationOptions?.each === 'record' ? 'record' : true },
  }));
}
