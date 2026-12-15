import type { AnyClass, ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';
import type { ConstraintMetadata } from './constraint-metadata.js';
import { getOwnStandardEntries } from './standard-metadata.js';
import { ValidationMetadata } from './validation-metadata.js';

type ConstraintClass = ClassConstructor<ValidatorConstraintInterface>;

function prototypeOf(value: unknown): object | null {
  return (typeof value === 'object' && value !== null) || typeof value === 'function'
    ? (Object.getPrototypeOf(value) as object | null)
    : null;
}

/**
 * Tells whether a rule of a class replaces a rule of an ancestor: they must come from the same decorator on the same
 * property. The decorators built on ValidateBy all have the custom validation type and differ by name; the rules of
 * `@Validate` differ by constraint class, and unnamed validator objects by identity.
 */
function isSameDecorator(own: ValidationMetadata, inherited: ValidationMetadata): boolean {
  return (
    own.propertyName === inherited.propertyName &&
    own.type === inherited.type &&
    (own.name ?? own.constraintCls ?? own.validator) ===
      (inherited.name ?? inherited.constraintCls ?? inherited.validator)
  );
}

/**
 * Keeps the validation rules of the decorated classes and the constraint classes that perform custom validations.
 * Decorators applied with `experimentalDecorators` add their rules directly. Standard decorators leave them on the
 * class, and the storage reads them the first time it looks the class up.
 */
export class MetadataStorage {
  readonly #validationMetadatas = new Map<AnyClass, ValidationMetadata[]>();
  readonly #constraintMetadatas = new Map<ConstraintClass, ConstraintMetadata[]>();
  /** The ancestors of the classes looked up, nearest first; weakly held, so that classes made at run time can go. */
  readonly #ancestors = new WeakMap<AnyClass, readonly AnyClass[]>();
  /** The classes whose standard decorator rules have been read. */
  readonly #imported = new WeakSet<AnyClass>();
  /** The classes whose standard decorator rules, and those of all their ancestors, have been read. */
  readonly #importedWithAncestors = new WeakSet<AnyClass>();

  /**
   * Adds a new validation metadata.
   */
  addValidationMetadata(metadata: ValidationMetadata): void {
    const metadatas = this.#validationMetadatas.get(metadata.target);
    if (metadatas) metadatas.push(metadata);
    else this.#validationMetadatas.set(metadata.target, [metadata]);
  }

  /**
   * Adds a new constraint metadata.
   */
  addConstraintMetadata(metadata: ConstraintMetadata): void {
    const metadatas = this.#constraintMetadatas.get(metadata.target);
    if (metadatas) metadatas.push(metadata);
    else this.#constraintMetadatas.set(metadata.target, [metadata]);
  }

  /**
   * Groups metadata by their property names. The record has no prototype, so that property names such as
   * `__proto__` or `toString` find only their own rules.
   */
  groupByPropertyName(metadata: ValidationMetadata[]): Record<string, ValidationMetadata[]> {
    const grouped = Object.create(null) as Record<string, ValidationMetadata[]>;
    for (const item of metadata) (grouped[item.propertyName] ??= []).push(item);
    return grouped;
  }

  /**
   * The rules that apply to the instances of a class when validating with the given options: the rules of the class
   * first, then those of its ancestors, the root's first. An inherited rule is left out when the class, or an ancestor
   * nearer to it, has the same decorator on the same property: a replaced decorator stays replaced in the subclasses.
   */
  getTargetValidationMetadatas(
    target: AnyClass,
    always: boolean,
    strictGroups: boolean,
    groups?: string[]
  ): ValidationMetadata[] {
    // A value without a class, such as an object made by Object.create(null), has no rules.
    if (typeof target !== 'function') return [];
    this.#import(target);

    const applies = (metadata: ValidationMetadata): boolean => {
      // The always option of a decorator wins over the one of the validation, which skips decorators with groups.
      if (metadata.always ?? (always && metadata.groups.length === 0)) return true;
      if (groups === undefined || groups.length === 0) return !strictGroups || metadata.groups.length === 0;
      return metadata.groups.some(group => groups.includes(group));
    };

    const own = (this.#validationMetadatas.get(target) ?? []).filter(applies);
    // The ancestors are read nearest first, so that the rules kept so far are those that can replace the next ones.
    let kept = own;
    const inherited: ValidationMetadata[][] = [];
    for (const ancestor of this.#getAncestors(target)) {
      const nearer = kept;
      const rules = (this.#validationMetadatas.get(ancestor) ?? []).filter(
        metadata => applies(metadata) && !nearer.some(nearerMetadata => isSameDecorator(nearerMetadata, metadata))
      );
      inherited.unshift(rules);
      kept = kept.concat(rules);
    }
    return own.concat(...inherited);
  }

  /**
   * The classes that have rules of their own in the storage. With experimentalDecorators that is every decorated
   * class. Standard decorators leave their rules on the class, which the storage reads only when it first looks the
   * class up, so their classes are listed only from then on.
   */
  getTargets(): AnyClass[] {
    return [...this.#validationMetadatas.keys()];
  }

  /**
   * Gets all validator constraints for the given object.
   */
  getTargetValidatorConstraints(target: ConstraintClass): ConstraintMetadata[] {
    return this.#constraintMetadatas.get(target) ?? [];
  }

  /**
   * Adds the rules that standard decorators left on a class and on its ancestors.
   */
  #import(target: AnyClass): void {
    if (this.#importedWithAncestors.has(target)) return;
    let complete = this.#importOwn(target);
    for (const ancestor of this.#getAncestors(target)) complete = this.#importOwn(ancestor) && complete;
    if (complete) this.#importedWithAncestors.add(target);
  }

  /**
   * Adds the rules that standard decorators left on one class. False while the class has no decorator metadata of its
   * own: it may still be in the middle of its definition, so it is read again at the next lookup.
   */
  #importOwn(cls: AnyClass): boolean {
    if (this.#imported.has(cls)) return true;
    const entries = getOwnStandardEntries(cls);
    if (entries === undefined) return false;
    this.#imported.add(cls);
    for (const entry of entries) this.addValidationMetadata(new ValidationMetadata({ ...entry, target: cls }));
    return true;
  }

  /**
   * The classes whose prototypes are on the prototype chain of a class's prototype, nearest first: the classes that
   * `instanceof` matches. Node's util.inherits links only the prototypes, so the chain of constructors would miss them.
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
        if (typeof constructor === 'function') found.push(constructor as AnyClass);
      }
      ancestors = found;
      this.#ancestors.set(target, ancestors);
    }
    return ancestors;
  }
}

/**
 * The global object holds the storage, so that every copy of this major version loaded in one process, such as its
 * ESM and its CommonJS build, shares the rules of the decorated classes. The key is this fork's own: upstream
 * class-validator, loaded next to it, keeps its rules apart.
 */
const STORAGE_KEY = Symbol.for('@kken94/class-validator.metadata-storage.v1');
const globalScope = globalThis as unknown as Record<symbol, MetadataStorage | undefined>;

/**
 * The storage of the validation rules: the entry point for tools that read them, such as schema generators.
 */
export function getMetadataStorage(): MetadataStorage {
  return (globalScope[STORAGE_KEY] ??= new MetadataStorage());
}
