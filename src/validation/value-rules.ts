import type { ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';

/** One validator of a rule: a rule of a constraint class has one for each `@ValidatorConstraint` of the class. */
export interface Check {
  readonly metadata: ValidationMetadata;
  readonly validator: ValidatorConstraintInterface | ClassConstructor<ValidatorConstraintInterface>;
  /** The key of its failure in the constraints of the error. */
  readonly key: string;
  readonly async: boolean;
  /** The rules of the items by their positions, for `@IsTuple()`: they run once the checks of the value are over. */
  readonly positions: readonly ValueRules[] | undefined;
  readonly alternatives: undefined;
}

/** A rule of `@AnyOf()`, which the value passes with one of its alternatives. */
export interface UnionCheck {
  readonly metadata: ValidationMetadata;
  /** The rules of each alternative, in the order in which they are tried. */
  readonly alternatives: readonly ValueRules[];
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
  readonly checks: readonly (Check | UnionCheck)[];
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
