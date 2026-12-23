import { ValidationTypes } from '../constants/validation-types.constant.js';
import type { ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import { usedConstraintClassOf } from '../metadata/constraint-class.js';
import type { MetadataStorage } from '../metadata/metadata-storage.js';
import { checksValue, requiresValue } from '../metadata/rule-kinds.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';

/** One validator of a rule: a rule of a constraint class has one for each `@ValidatorConstraint` of the class. */
export interface Check {
  readonly metadata: ValidationMetadata;
  readonly validator: ValidatorConstraintInterface | ClassConstructor<ValidatorConstraintInterface>;
  /** The key of its failure in the constraints of the error. */
  readonly key: string;
  readonly async: boolean;
}

/** The rules of the items of a collection. */
export interface ItemRules {
  /** Whether the value must be a record, for `each: 'record'`, rather than an array, a Set or a Map. */
  readonly record: boolean;
  /** The rules that check the items, for which the value must be a collection. */
  readonly checking: readonly ValidationMetadata[];
  /** Those of them that need the collection to be there. */
  readonly requiring: readonly ValidationMetadata[];
  readonly rules: ValueRules;
}

/** The rules of one value, a property or an item of a collection, sorted by what they do. */
export interface ValueRules {
  /** Whether `@ValidatePromise()` waits for the value. */
  readonly awaited: boolean;
  readonly conditions: readonly ValidationMetadata[];
  /** The checks of `@IsDefined()`, which run whatever the skip options say. */
  readonly defined: readonly Check[];
  /** Every check in the order it runs, those of `@IsDefined()` first. */
  readonly checks: readonly Check[];
  /** The rules of `@ValidateNested()`. */
  readonly nested: readonly ValidationMetadata[];
  /** Those of them that need the object to be there. */
  readonly requiring: readonly ValidationMetadata[];
  /** The rules with `each: true`, and then those with `each: 'record'`, when some check the items. */
  readonly items: readonly ItemRules[];
}

/** The rules of a value that has none, such as an object as a whole. */
export const NO_RULES: ValueRules = {
  awaited: false,
  conditions: [],
  defined: [],
  checks: [],
  nested: [],
  requiring: [],
  items: [],
};

/** The options of the validation that decide whether a rule needs its value. */
type GroupOptions = Pick<ValidatorOptions, 'groups' | 'always'>;

/**
 * The checks of a rule, under their keys: the name of the rule, else that of its constraint class, else the default
 * key given. The name of a property rule with a constraint class is that of the class.
 */
export function checksOf(storage: MetadataStorage, metadata: ValidationMetadata, defaultKey: string): Check[] {
  if (metadata.validator) {
    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- an empty name gives the default too.
    return [{ metadata, validator: metadata.validator, key: metadata.name || defaultKey, async: metadata.async }];
  }
  const constraintClass = usedConstraintClassOf(metadata);
  if (constraintClass === undefined) return [];
  const ownName = metadata.type === ValidationTypes.OBJECT_VALIDATION ? metadata.name : undefined;
  return storage.getTargetValidatorConstraints(constraintClass).map(({ target, name, async }) => ({
    metadata,
    validator: target,
    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- an empty name gives the default too.
    key: ownName || name || defaultKey,
    async,
  }));
}

/** The rules of the items: at most two lists, since a value is a collection or a record, never both. */
function itemRulesOf(
  storage: MetadataStorage,
  rules: readonly ValidationMetadata[],
  options: GroupOptions,
): ItemRules[] {
  const items: ItemRules[] = [];
  for (const each of [true, 'record'] as const) {
    const list = rules.filter(rule => rule.each === each);
    const checking = list.filter(checksValue);
    // Rules that check nothing, such as conditions without a rule to skip, ask for no collection.
    if (checking.length === 0) continue;
    const requiring = checking.filter(rule => requiresValue(rule, options));
    items.push({ record: each === 'record', checking, requiring, rules: valueRulesOf(storage, list, options, true) });
  }
  return items;
}

/**
 * Sorts the rules of a value, in one pass. A rule with `each` is a rule of the items of the value.
 *
 * @param ofItems - Whether the value is an item, whose rules are those with `each`.
 */
export function valueRulesOf(
  storage: MetadataStorage,
  rules: readonly ValidationMetadata[],
  options: GroupOptions,
  ofItems = false,
): ValueRules {
  const conditions: ValidationMetadata[] = [];
  const defined: Check[] = [];
  const custom: Check[] = [];
  const nested: ValidationMetadata[] = [];
  let awaited = false;
  let hasItemRules = false;
  for (const rule of rules) {
    if (rule.each && !ofItems) hasItemRules = true;
    else if (rule.type === ValidationTypes.CUSTOM_VALIDATION) custom.push(...checksOf(storage, rule, rule.type));
    else if (rule.type === ValidationTypes.CONDITIONAL_VALIDATION) conditions.push(rule);
    else if (rule.type === ValidationTypes.NESTED_VALIDATION) nested.push(rule);
    else if (rule.type === ValidationTypes.IS_DEFINED) defined.push(...checksOf(storage, rule, rule.type));
    else if (rule.type === ValidationTypes.PROMISE_VALIDATION) awaited = true;
  }
  return {
    awaited,
    conditions,
    defined,
    checks: [...defined, ...custom],
    nested,
    requiring: nested.filter(rule => requiresValue(rule, options)),
    items: hasItemRules ? itemRulesOf(storage, rules, options) : [],
  };
}
