import type { AnyClass, ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';
import { ALLOW_IF } from './condition-entries.js';
import { constraintClassOf } from './constraint-class.js';
import type { ConstraintMetadata } from './constraint-metadata.js';
import { refuseEarlierRules } from './earlier-version.js';
import { insertAtPlace } from './rule-places.js';
import { getSharedData, type SharedData } from './shared-data.js';
import { getOwnStandardEntries } from './standard-metadata.js';
import { createValidationMetadata, type ValidationMetadata } from './validation-metadata.js';
import { VALIDATE_OBJECT, ValidationTypes } from '../constants/validation-types.constant.js';

function prototypeOf(value: unknown): object | null {
  return typeof value === 'object' && value !== null ? (Object.getPrototypeOf(value) as object | null) : null;
}

/**
 * The kinds of rules that shape how a property is validated rather than check its value: `@IsOptional`, `@ValidateIf`,
 * `@IsNullable`, `@IsUndefinable` and `@AllowIf` (conditions), `@ValidateNested`, `@ValidatePromise` and `@Allow`.
 * Without groups of their own they apply whatever the groups of the validation, so that the rules of a group never run
 * on a value that the property declares optional, nested data is never left unvalidated, and the whitelist keeps the
 * property, or removes the one that is not allowed.
 */
const STRUCTURAL_TYPES: ReadonlySet<string> = new Set([
  ValidationTypes.CONDITIONAL_VALIDATION,
  ValidationTypes.NESTED_VALIDATION,
  ValidationTypes.PROMISE_VALIDATION,
  ValidationTypes.WHITELIST,
]);

/**
 * What tells a rule from the others of its type on a property. The decorators built on ValidateBy all have the custom
 * validation type and differ by name; the rules of `@Validate` differ by constraint class, and unnamed validator objects
 * by identity. A constraint class that a cycle of imports keeps unread counts as a class of its own: the function that
 * gives it stands for it.
 */
function identityOf(metadata: ValidationMetadata): unknown {
  return metadata.name ?? constraintClassOf(metadata) ?? metadata.constraintCls ?? metadata.validator;
}

/**
 * Tells whether a rule of a class replaces a rule of an ancestor: they must come from the same decorator on the same
 * property.
 */
function isSameDecorator(own: ValidationMetadata, inherited: ValidationMetadata): boolean {
  return (
    own.propertyName === inherited.propertyName &&
    own.type === inherited.type &&
    identityOf(own) === identityOf(inherited)
  );
}

/**
 * Tells whether a rule of a class leaves out a rule of an ancestor: one of the same decorator, or a condition of the
 * same property, whose conditions come from the nearest class with a rule on it, so that this class decides whether the
 * property is optional. `@AllowIf` stays: it restricts who may send the property, and a class that adds a rule must not
 * lift the restriction without saying so.
 */
function replaces(own: ValidationMetadata, inherited: ValidationMetadata): boolean {
  return (
    isSameDecorator(own, inherited) ||
    (own.propertyName === inherited.propertyName &&
      inherited.type === ValidationTypes.CONDITIONAL_VALIDATION &&
      inherited.name !== ALLOW_IF)
  );
}

/**
 * What tells whether a rule of the whole object replaces the one of an ancestor: the key of its failures, which is its
 * `name` option, else the name that `@ValidatorConstraint` gave its constraint class, else `validateObject`. A class
 * that a cycle of imports keeps unread has no name yet: the function that gives it stands for it.
 */
function objectRuleIdentity(metadata: ValidationMetadata): unknown {
  if (metadata.name) return metadata.name;
  const constraintClass = constraintClassOf(metadata);
  if (constraintClass === undefined) return metadata.constraintCls ?? VALIDATE_OBJECT;
  // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- an empty name gives the default too.
  return getSharedData().constraints.get(constraintClass)?.[0]?.name || VALIDATE_OBJECT;
}

/**
 * Whether a rule applies to a validation with the given options. The `always` option of a decorator wins over the one
 * of the validation, which skips decorators with groups; the rules without groups that shape the validation, such as
 * `@IsOptional`, apply whatever the groups.
 */
function appliesTo(
  always: boolean,
  strictGroups: boolean,
  groups: string[] | undefined,
): (metadata: ValidationMetadata) => boolean {
  return metadata => {
    if (metadata.always ?? (always && metadata.groups.length === 0)) return true;
    if (metadata.groups.length === 0 && STRUCTURAL_TYPES.has(metadata.type)) return true;
    if (groups === undefined || groups.length === 0) return !strictGroups || metadata.groups.length === 0;
    return metadata.groups.some(group => groups.includes(group));
  };
}

/**
 * Adds a rule to the rules of its class in the shared data, at the place of its decorator.
 */
function addRule(data: SharedData, metadata: ValidationMetadata): void {
  const metadatas = data.validations.get(metadata.target);
  if (metadatas) insertAtPlace(metadatas, metadata);
  else data.validations.set(metadata.target, [metadata]);
}

/**
 * The rules of a class and of its ancestors, those of the ancestors first: the storage lists those of the class first.
 */
export function inheritedFirst(rules: readonly ValidationMetadata[], target: AnyClass): readonly ValidationMetadata[] {
  // Most classes have no ancestor with rules, and every validation sorts the rules of each property.
  if (rules.every(rule => rule.target === target)) return rules;
  const isOwn = (rule: ValidationMetadata): number => Number(rule.target === target);
  return [...rules].sort((first, second) => isOwn(first) - isOwn(second));
}

/**
 * Reads and adds the validation rules of the decorated classes and the constraint classes that perform custom
 * validations. Decorators applied with `experimentalDecorators` add their rules directly. Standard decorators leave them
 * on the class, and the storage reads them the first time it looks the class up.
 *
 * The rules are plain data that every copy of this major version loaded in one process shares, such as its ESM and its
 * CommonJS build. Each copy has a storage of its own over that data, so that every method works whichever copy, of
 * whichever 2.x release, loaded first. A class that class-validator 1.x decorated, or that extends one, throws a
 * `TypeError` when it is looked up: its rules are in a shape that this version cannot read.
 */
export class MetadataStorage {
  /** The ancestors of the classes looked up, nearest first; weakly held, so that classes made at run time can go. */
  readonly #ancestors = new WeakMap<AnyClass, readonly AnyClass[]>();

  /**
   * Adds a rule to a class. The rules of a property run in the order their decorators are written; a rule added
   * without a decorator, as `registerDecorator` adds it, runs after those of the decorators, in the order of the calls.
   */
  addValidationMetadata(metadata: ValidationMetadata): void {
    const data = getSharedData();
    // The rules that standard decorators left on the class come first, as their decorators were applied first.
    this.#importOwn(data, metadata.target);
    addRule(data, metadata);
  }

  /**
   * Adds what `@ValidatorConstraint` declares about a constraint class.
   */
  addConstraintMetadata(metadata: ConstraintMetadata): void {
    const { constraints } = getSharedData();
    const metadatas = constraints.get(metadata.target);
    if (metadatas) metadatas.push(metadata);
    else constraints.set(metadata.target, [metadata]);
  }

  /**
   * Groups rules by the names of their properties, which come in the order of their first rules.
   */
  groupByPropertyName(metadata: readonly ValidationMetadata[]): Map<string, ValidationMetadata[]> {
    const grouped = new Map<string, ValidationMetadata[]>();
    for (const item of metadata) {
      const list = grouped.get(item.propertyName);
      if (list === undefined) grouped.set(item.propertyName, [item]);
      else list.push(item);
    }
    return grouped;
  }

  /**
   * The rules that apply to the instances of a class when validating with the given options: the rules of the class
   * first, then those of its ancestors, the root's first, the rules of each class and property in the order their
   * decorators are written. An inherited rule is left out when the class, or an ancestor nearer to it, has the same
   * decorator on the same property: a replaced decorator stays replaced in the subclasses. The conditions of a property,
   * such as `@IsOptional`, come from the nearest class with a rule on it, except those of `@AllowIf`, which only another
   * `@AllowIf` replaces. With groups, a rule applies when it has one of them or its `always` option, or the `always`
   * option of the validation and no groups; the rules without groups that shape the validation, such as `@IsOptional`
   * and `@ValidateNested`, apply whatever the groups. Only the rules that apply replace others.
   */
  getTargetValidationMetadatas(
    target: AnyClass,
    always = false,
    strictGroups = false,
    groups?: string[],
  ): ValidationMetadata[] {
    // A value without a class, such as an object made by Object.create(null), has no rules.
    if (typeof target !== 'function') return [];
    const data = getSharedData();
    this.#import(data, target);

    const appliesToValidation = appliesTo(always, strictGroups, groups);
    // The rules of the whole object have methods of their own: listed here, they would name a property ''.
    const applies = (metadata: ValidationMetadata): boolean =>
      metadata.type !== ValidationTypes.OBJECT_VALIDATION && appliesToValidation(metadata);

    const own = (data.validations.get(target) ?? []).filter(applies);
    // The ancestors are read nearest first, so that the rules kept so far are those that can replace the next ones.
    let kept = own;
    const inherited: ValidationMetadata[][] = [];
    for (const ancestor of this.#getAncestors(target)) {
      const nearer = kept;
      const rules = (data.validations.get(ancestor) ?? []).filter(
        metadata => applies(metadata) && !nearer.some(nearerMetadata => replaces(nearerMetadata, metadata)),
      );
      inherited.unshift(rules);
      kept = kept.concat(rules);
    }
    return own.concat(...inherited);
  }

  /**
   * The rules of the whole object, of `@ValidateObject()`, that apply to the instances of a class when validating with
   * the given options, chosen by the groups as `getTargetValidationMetadatas` chooses the rules of properties. They come
   * in the order they are written, those of the ancestors first, from the root of the hierarchy down. A rule of a class
   * replaces an inherited rule with the same name: the key of its failures, which is its `name` option, else the name of
   * its constraint class, else `validateObject`.
   */
  getTargetObjectValidationMetadatas(
    target: AnyClass,
    always = false,
    strictGroups = false,
    groups?: string[],
  ): ValidationMetadata[] {
    if (typeof target !== 'function') return [];
    const data = getSharedData();
    this.#import(data, target);

    const applies = appliesTo(always, strictGroups, groups);
    const replaced = new Set<unknown>();
    const kept: ValidationMetadata[][] = [];
    // The classes are read nearest first, so that the names kept so far are those that replace the next rules.
    for (const cls of [target, ...this.#getAncestors(target)]) {
      const rules = (data.validations.get(cls) ?? []).filter(
        metadata =>
          metadata.type === ValidationTypes.OBJECT_VALIDATION &&
          applies(metadata) &&
          !replaced.has(objectRuleIdentity(metadata)),
      );
      for (const rule of rules) replaced.add(objectRuleIdentity(rule));
      kept.unshift(rules);
    }
    return kept.flat();
  }

  /**
   * The classes that have rules of their own in the storage. With experimentalDecorators that is every decorated
   * class. Standard decorators leave their rules on the class, which the storage reads only when it first looks the
   * class up, so their classes are listed only from then on.
   */
  getTargets(): AnyClass[] {
    return [...getSharedData().validations.keys()];
  }

  /**
   * What `@ValidatorConstraint` declared about a constraint class.
   */
  getTargetValidatorConstraints(target: ClassConstructor<ValidatorConstraintInterface>): ConstraintMetadata[] {
    return getSharedData().constraints.get(target) ?? [];
  }

  /**
   * Adds the rules that standard decorators left on a class and on its ancestors.
   */
  #import(data: SharedData, target: AnyClass): void {
    this.#importOwn(data, target);
    for (const ancestor of this.#getAncestors(target)) this.#importOwn(data, ancestor);
  }

  /**
   * Adds the rules that standard decorators left on one class, unless a copy of the library already did. A class
   * without decorator metadata of its own may still be in the middle of its definition: it is read again at the next
   * lookup.
   */
  #importOwn(data: SharedData, cls: AnyClass): void {
    if (data.imported.has(cls)) return;
    const entries = getOwnStandardEntries(cls);
    if (entries === undefined) return;
    data.imported.add(cls);
    for (const entry of entries) addRule(data, createValidationMetadata({ ...entry, target: cls }));
  }

  /**
   * The classes whose prototypes are on the prototype chain of a class's prototype, nearest first: the classes that
   * `instanceof` matches. Node's util.inherits links only the prototypes, so the chain of constructors would miss them.
   * They are read once for each class, which is when a class with rules of class-validator 1.x among them is refused.
   */
  #getAncestors(target: AnyClass): readonly AnyClass[] {
    let ancestors = this.#ancestors.get(target);
    if (ancestors === undefined) {
      const found: AnyClass[] = [];
      for (
        let prototype = prototypeOf(target.prototype);
        prototype !== null && prototype !== Object.prototype;
        prototype = prototypeOf(prototype)
      ) {
        const constructor: unknown = Object.hasOwn(prototype, 'constructor')
          ? (prototype as { constructor: unknown }).constructor
          : undefined;
        if (typeof constructor === 'function') found.push(constructor);
      }
      for (const cls of [target, ...found]) refuseEarlierRules(cls);
      ancestors = found;
      this.#ancestors.set(target, ancestors);
    }
    return ancestors;
  }
}

/** The storage of this copy of the library. */
const storage = new MetadataStorage();

/**
 * The storage of the validation rules: the entry point for tools that read them, such as schema generators. Each copy
 * of this major version loaded in one process, such as its ESM and its CommonJS build, has a storage of its own, and
 * every storage reads and changes the same rules.
 */
export function getMetadataStorage(): MetadataStorage {
  return storage;
}
