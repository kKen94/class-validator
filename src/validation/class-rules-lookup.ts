import { VALIDATE_OBJECT } from '../constants/validation-types.constant.js';
import type { AnyClass } from '../interfaces/class-constructor.type.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import { ALLOW_IF } from '../metadata/condition-entries.js';
import { getMetadataStorage } from '../metadata/metadata-storage.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import { RuleSorter } from './rule-sorter.js';
import type { Check, ValueRules } from './value-rules.js';

/** The rules of a class for one validation. */
export interface ClassRules {
  /** The rules of each property: the properties that the class itself decorates come first. */
  readonly properties: ReadonlyMap<string, ValueRules>;
  /** The conditions of `@AllowIf()`, by property. */
  readonly allowing: ReadonlyMap<string, readonly ValidationMetadata[]>;
  /** The checks of the rules of `@ValidateObject()`, in the order they run. */
  readonly objectChecks: readonly Check[];
}

/** The rules of an object whose class has none. */
export const NO_CLASS_RULES: ClassRules = { properties: new Map(), allowing: new Map(), objectChecks: [] };

/**
 * The rules of the classes that one validation meets, looked up and sorted once for each.
 */
export class ClassRulesLookup {
  readonly #storage = getMetadataStorage();
  readonly #options: ValidatorOptions;
  readonly #sorter: RuleSorter;
  readonly #found = new Map<AnyClass, ClassRules | undefined>();

  constructor(options: ValidatorOptions) {
    this.#options = options;
    this.#sorter = new RuleSorter(options);
  }

  /**
   * The rules of a class for the groups of this validation, or undefined when neither the class nor its ancestors
   * have rules. A class whose rules all belong to other groups is known, and has nothing to check.
   */
  find(target: AnyClass): ClassRules | undefined {
    if (this.#found.has(target)) return this.#found.get(target);
    const rules = this.#lookUp(target);
    this.#found.set(target, rules);
    return rules;
  }

  #lookUp(target: AnyClass): ClassRules | undefined {
    const storage = this.#storage;
    const { groups, always = false, strictGroups = false } = this.#options;
    const metadatas = storage.getTargetValidationMetadatas(target, always, strictGroups, groups);
    const objectRules = storage.getTargetObjectValidationMetadatas(target, always, strictGroups, groups);
    const known =
      metadatas.length > 0 ||
      objectRules.length > 0 ||
      storage.getTargetValidationMetadatas(target, false, false).length > 0 ||
      storage.getTargetObjectValidationMetadatas(target, false, false).length > 0;
    if (!known) return undefined;

    const properties = new Map<string, ValueRules>();
    const allowing = new Map<string, readonly ValidationMetadata[]>();
    // The rules of a property run in the order they are written, those of the ancestors first, from the root down.
    // The storage lists the class's own first, so that its properties come first, and the sort is stable.
    const isOwn = (metadata: ValidationMetadata): number => Number(metadata.target === target);
    for (const [property, list] of storage.groupByPropertyName(metadatas)) {
      if (list.some(metadata => metadata.target !== target)) list.sort((first, second) => isOwn(first) - isOwn(second));
      const rules = this.#sorter.sort(list);
      properties.set(property, rules);
      const conditions = rules.conditions.filter(rule => rule.name === ALLOW_IF);
      if (conditions.length > 0) allowing.set(property, conditions);
    }
    const objectChecks = objectRules.flatMap(rule => this.#sorter.checksOf(rule, VALIDATE_OBJECT));
    return { properties, allowing, objectChecks };
  }
}
