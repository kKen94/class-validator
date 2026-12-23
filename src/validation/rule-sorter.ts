import { ValidationTypes } from '../constants/validation-types.constant.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import { usedConstraintClassOf } from '../metadata/constraint-class.js';
import { getMetadataStorage } from '../metadata/metadata-storage.js';
import { checksValue, requiresValue } from '../metadata/rule-kinds.js';
import { ANY_OF, itemRulesOf } from '../metadata/rule-lists.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import type { Check, ItemRules, UnionCheck, ValueRules } from './value-rules.js';

/**
 * Sorts the rules of the values that one validation meets by what they do.
 */
export class RuleSorter {
  readonly #storage = getMetadataStorage();
  readonly #options: Pick<ValidatorOptions, 'groups' | 'always'>;

  /**
   * @param options - The options of the validation: its groups decide whether a rule needs its value.
   */
  constructor(options: Pick<ValidatorOptions, 'groups' | 'always'>) {
    this.#options = options;
  }

  /**
   * Sorts the rules of a property, or those of a list that `@AnyOf()` or `@IsTuple()` was given.
   */
  sort(rules: readonly ValidationMetadata[]): ValueRules {
    const ofItems = rules.filter(rule => rule.each);
    return this.#sort(ofItems.length === 0 ? rules : rules.filter(rule => !rule.each), ofItems);
  }

  /**
   * The checks of a rule, under their keys: the name of the rule, else that of its constraint class, else the default
   * key given. The name of a property rule with a constraint class is that of the class.
   *
   * @param positions - The rules of the positions of a tuple, for the rule of `@IsTuple()`.
   */
  checksOf(metadata: ValidationMetadata, defaultKey: string, positions?: readonly ValueRules[]): Check[] {
    const { name: ownName, validator, async } = metadata;
    if (validator) {
      // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- an empty name gives the default too.
      return [{ metadata, validator, key: ownName || defaultKey, async, positions, alternatives: undefined }];
    }
    const constraintClass = usedConstraintClassOf(metadata);
    if (constraintClass === undefined) return [];
    const objectRuleName = metadata.type === ValidationTypes.OBJECT_VALIDATION ? ownName : undefined;
    return this.#storage.getTargetValidatorConstraints(constraintClass).map(({ target, name, async: isAsync }) => ({
      metadata,
      validator: target,
      // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- an empty name gives the default too.
      key: objectRuleName || name || defaultKey,
      async: isAsync,
      positions,
      alternatives: undefined,
    }));
  }

  /**
   * @param rules - The rules about the value itself.
   * @param ofItems - The rules about its items.
   */
  #sort(rules: readonly ValidationMetadata[], ofItems: readonly ValidationMetadata[]): ValueRules {
    const conditions: ValidationMetadata[] = [];
    const defined: Check[] = [];
    const custom: (Check | UnionCheck)[] = [];
    const nested: ValidationMetadata[] = [];
    let awaited = false;
    for (const rule of rules) {
      const { type } = rule;
      if (type === ValidationTypes.CUSTOM_VALIDATION) custom.push(...this.#customChecks(rule));
      else if (type === ValidationTypes.CONDITIONAL_VALIDATION) conditions.push(rule);
      else if (type === ValidationTypes.NESTED_VALIDATION) nested.push(rule);
      else if (type === ValidationTypes.IS_DEFINED) defined.push(...this.checksOf(rule, type));
      else if (type === ValidationTypes.PROMISE_VALIDATION) awaited = true;
    }
    return {
      awaited,
      conditions,
      defined,
      checks: [...defined, ...custom],
      nested,
      requiring: this.#requiring(nested),
      items: ofItems.length > 0 ? this.#sortItems(ofItems) : [],
    };
  }

  /** The checks of a custom rule, which may be made of lists of rules, as those of `@AnyOf()` and `@IsTuple()` are. */
  #customChecks(rule: ValidationMetadata): (Check | UnionCheck)[] {
    const lists = rule.rules?.map(list => this.sort(list));
    if (lists !== undefined && rule.name === ANY_OF) return [{ metadata: rule, alternatives: lists }];
    return this.checksOf(rule, rule.type, lists);
  }

  /** The rules of the items: at most two lists, since a value is a collection or a record, never both. */
  #sortItems(rules: readonly ValidationMetadata[]): ItemRules[] {
    const items: ItemRules[] = [];
    for (const each of [true, 'record'] as const) {
      const list = rules.filter(rule => rule.each === each);
      const checking = list.filter(checksValue);
      // Rules that check nothing, such as conditions without a rule to skip, ask for no collection.
      if (checking.length === 0) continue;
      // A rule with `each` is about the item. So are the rules that `@ValidateEach()` lists, but for those with an
      // `each` of their own: they are about the items of the item.
      const own: ValidationMetadata[] = [];
      const inner: ValidationMetadata[] = [];
      for (const rule of list) {
        const listed = itemRulesOf(rule);
        if (listed === undefined) own.push(rule);
        else for (const other of listed) (other.each ? inner : own).push(other);
      }
      const record = each === 'record';
      items.push({ record, checking, requiring: this.#requiring(checking), rules: this.#sort(own, inner) });
    }
    return items;
  }

  /** The rules that need the value they check, or the collection whose items they check, to be there. */
  #requiring(rules: readonly ValidationMetadata[]): readonly ValidationMetadata[] {
    return rules.filter(rule => requiresValue(rule, this.#options));
  }
}
