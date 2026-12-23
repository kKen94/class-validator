import { ValidationTypes } from '../../constants/validation-types.constant.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import { ANY_OF, type RuleList, rulesOfLists } from '../../metadata/rule-lists.js';
import { propertyDecorator } from '../../utils/decorator.util.js';

export { ANY_OF, type RuleDecorator, type RuleList } from '../../metadata/rule-lists.js';

/**
 * Checks that the value passes one of several alternatives, each a decorator or a list of decorators whose rules apply
 * together. With `each`, each item passes one, not always the same.
 *
 * ```typescript
 * class Search {
 *   @AnyOf([IsUUID(), IsMongoId()])
 *   id!: string;
 *
 *   @AnyOf([IsString(), [IsArray(), IsString({ each: true })]])
 *   words!: string | string[];
 * }
 * ```
 *
 * The alternatives are tried in their order, until the value passes one. In each, the rules about the value itself run
 * first, and the first that fails ends it: its items and its nested objects are looked at only once those passed. When
 * the value passes none, and one alternative alone failed only inside, in an item or in a nested object, that one was
 * meant, and its errors are the errors of the value. Otherwise the value fails with the key `anyOf`, and a message that
 * joins those of the alternatives, which are its constraints.
 *
 * Conditions such as `@IsNullable()` can be among the rules of an alternative. The groups go to `@AnyOf()` itself, and
 * `@ValidatePromise()` and `@AllowIf()` next to it.
 *
 * @param alternatives - The decorators, called, such as `IsString()`, and the lists of them.
 */
export function AnyOf(alternatives: readonly RuleList[], validationOptions?: ValidationOptions): MemberDecorator {
  const rules = rulesOfLists('@AnyOf()', alternatives);
  return propertyDecorator('@AnyOf()', () => ({
    type: ValidationTypes.CUSTOM_VALIDATION,
    name: ANY_OF,
    rules,
    validationOptions,
  }));
}
