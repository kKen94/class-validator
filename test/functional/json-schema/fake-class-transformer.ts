import type { AnyClass } from '../../../src/index';
import type {
  ClassTransformerDirectionOptions,
  ClassTransformerMetadataStorage,
  ClassTransformerTypeMetadata,
} from '../../../src/json-schema/index';

type ExposeOptions = ClassTransformerDirectionOptions & { name?: string; path?: readonly string[] };
type ByProperty<T> = Map<AnyClass, Map<string | undefined, T>>;

/**
 * A stand-in for the metadata storage of @kken94/class-transformer, which is not on npm yet. It answers as that
 * storage does: a property looks up its class and then its ancestors, nearest first, and the strategy is the one of
 * the class itself or, when it has neither `@Expose()` nor `@Exclude()`, the one of its nearest ancestor with either.
 * The tests fill it directly instead of through class-transformer's decorators.
 */
export class FakeTransformerStorage implements ClassTransformerMetadataStorage {
  readonly #types: ByProperty<ClassTransformerTypeMetadata> = new Map();
  readonly #excludes: ByProperty<{ options: ClassTransformerDirectionOptions }> = new Map();
  readonly #exposes: ByProperty<{ options: ExposeOptions }> = new Map();

  /** `@Type(typeFunction, options)`, with the declared type that experimentalDecorators would reflect. */
  type(
    target: AnyClass,
    propertyName: string,
    typeFunction: ClassTransformerTypeMetadata['typeFunction'],
    options: ClassTransformerTypeMetadata['options'] = {},
    reflectedType?: unknown,
  ): this {
    this.#set(this.#types, target, propertyName, { typeFunction, options, reflectedType });
    return this;
  }

  /** `@Exclude(options)`, on a property or, without one, on the class. */
  exclude(target: AnyClass, propertyName?: string, options: ClassTransformerDirectionOptions = {}): this {
    this.#set(this.#excludes, target, propertyName, { options });
    return this;
  }

  /** `@Expose(options)`, on a property or, without one, on the class. */
  expose(target: AnyClass, propertyName?: string, options: ExposeOptions = {}): this {
    this.#set(this.#exposes, target, propertyName, { options });
    return this;
  }

  findTypeMetadata(target: AnyClass, propertyName: string): ClassTransformerTypeMetadata | undefined {
    return this.#find(this.#types, target, propertyName);
  }

  findExcludeMetadata(
    target: AnyClass,
    propertyName: string,
  ): { options: ClassTransformerDirectionOptions } | undefined {
    return this.#find(this.#excludes, target, propertyName);
  }

  findExposeMetadata(target: AnyClass, propertyName: string): { options: ExposeOptions } | undefined {
    return this.#find(this.#exposes, target, propertyName);
  }

  getStrategy(target: AnyClass): 'excludeAll' | 'exposeAll' | 'none' {
    for (let current: unknown = target; typeof current === 'function'; current = Object.getPrototypeOf(current)) {
      const exclude = this.#excludes.get(current as AnyClass)?.has(undefined) === true;
      const expose = this.#exposes.get(current as AnyClass)?.has(undefined) === true;
      if (exclude && expose) return 'none';
      if (exclude || expose) return exclude ? 'excludeAll' : 'exposeAll';
    }
    return 'none';
  }

  #set<T>(map: ByProperty<T>, target: AnyClass, propertyName: string | undefined, value: T): void {
    let byProperty = map.get(target);
    if (!byProperty) map.set(target, (byProperty = new Map()));
    byProperty.set(propertyName, value);
  }

  #find<T>(map: ByProperty<T>, target: AnyClass, propertyName: string): T | undefined {
    for (let current: unknown = target; typeof current === 'function'; current = Object.getPrototypeOf(current)) {
      const found = map.get(current as AnyClass)?.get(propertyName);
      if (found) return found;
    }
    return undefined;
  }
}
