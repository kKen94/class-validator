import type { AnyClass } from '../../src';

/** The key of the data that @kken94/class-transformer shares on the global object. */
export const SHARED_DATA_KEY = Symbol.for('@kken94/class-transformer.metadata-storage.v1');

/** The key of the entries of class-transformer in the decorator metadata of a class. */
const TRANSFORMER_ENTRIES = Symbol.for('@kken94/class-transformer.decorator-entries.v1');

/** A record of the shared data: the metadata of one decorator, with its class. */
export interface TransformerRecord {
  readonly target: AnyClass;
  readonly propertyName: string | undefined;
  readonly options: Readonly<Record<string, unknown>>;
  readonly [field: string]: unknown;
}

/** An entry of a class's own decorator metadata: the metadata of one decorator, without its class. */
export interface TransformerEntry {
  readonly kind: 'type' | 'transform' | 'expose' | 'exclude';
  readonly metadata: Readonly<Record<string, unknown>>;
}

type ByProperty<K, T> = Map<AnyClass, Map<K, T>>;

/**
 * The data that @kken94/class-transformer 1.x shares with other libraries, as its README documents it: an object
 * with `version: 1` and four maps, by class and then by property name, under {@link SHARED_DATA_KEY} of the global
 * object. Its decorators compiled with experimentalDecorators fill it; the tests fill it with the same records
 * instead, since this package does not depend on class-transformer. Change it only with the documented shape.
 */
export class ClassTransformerData {
  readonly version = 1;
  revision = 0;
  readonly types: ByProperty<string, TransformerRecord> = new Map();
  readonly transforms: ByProperty<string, TransformerRecord[]> = new Map();
  readonly exposes: ByProperty<string | undefined, TransformerRecord> = new Map();
  readonly excludes: ByProperty<string | undefined, TransformerRecord> = new Map();

  /** Puts a new instance on the global object, as class-transformer does when it loads. */
  static install(): ClassTransformerData {
    const data = new ClassTransformerData();
    // The shared data is a plain object: the methods of this class stay out of it.
    const { version, types, transforms, exposes, excludes } = data;
    Reflect.set(globalThis, SHARED_DATA_KEY, { version, revision: 0, types, transforms, exposes, excludes });
    return data;
  }

  /** Removes the shared data from the global object, as when class-transformer is not loaded. */
  static remove(): void {
    Reflect.deleteProperty(globalThis, SHARED_DATA_KEY);
  }

  /** `@Type(typeFunction, options)` on a property, with the declared type that experimentalDecorators reflects. */
  addType(
    target: AnyClass,
    propertyName: string,
    typeFunction: () => unknown,
    options: Record<string, unknown> = {},
    reflectedType?: unknown,
  ): this {
    this.#add(this.types, target, propertyName, { target, propertyName, reflectedType, typeFunction, options });
    return this;
  }

  /** `@Transform(transformFn, options)` on a property; the records of a property keep the order of the decorators. */
  addTransform(
    target: AnyClass,
    propertyName: string,
    transformFn: (params: { value: unknown }) => unknown,
    options: Record<string, unknown> = {},
  ): this {
    const byProperty = this.#classMap(this.transforms, target);
    byProperty.set(propertyName, [
      ...(byProperty.get(propertyName) ?? []),
      { target, propertyName, transformFn, options },
    ]);
    return this;
  }

  /** `@Expose(options)` on a property or, with the property name undefined, on the class. */
  addExpose(target: AnyClass, propertyName: string | undefined, options: Record<string, unknown> = {}): this {
    this.#add(this.exposes, target, propertyName, { target, propertyName, options });
    return this;
  }

  /** `@Exclude(options)` on a property or, with the property name undefined, on the class. */
  addExclude(target: AnyClass, propertyName: string | undefined, options: Record<string, unknown> = {}): this {
    this.#add(this.excludes, target, propertyName, { target, propertyName, options });
    return this;
  }

  #classMap<K, T>(map: ByProperty<K, T>, target: AnyClass): Map<K, T> {
    let byProperty = map.get(target);
    if (!byProperty) map.set(target, (byProperty = new Map()));
    return byProperty;
  }

  #add<K>(map: ByProperty<K, TransformerRecord>, target: AnyClass, key: K, record: TransformerRecord): void {
    this.#classMap(map, target).set(key, record);
  }
}

/**
 * Gives a class the entries of class-transformer in its own decorator metadata, as its standard decorators do, in the
 * order they were applied.
 */
export function setTransformerEntries(cls: AnyClass, entries: readonly TransformerEntry[]): void {
  const metadataKey = (Symbol as { metadata?: symbol }).metadata ?? Symbol.for('Symbol.metadata');
  const metadata: Record<PropertyKey, unknown> = Object.hasOwn(cls, metadataKey)
    ? (Reflect.get(cls, metadataKey) as Record<PropertyKey, unknown>)
    : Object.create(null);
  metadata[TRANSFORMER_ENTRIES] = entries;
  Object.defineProperty(cls, metadataKey, { value: metadata, writable: true, enumerable: true, configurable: true });
}

/** The entries of class-transformer that a class has as its own decorator metadata. */
export function transformerEntriesOf(cls: AnyClass): unknown {
  const metadataKey = (Symbol as { metadata?: symbol }).metadata ?? Symbol.for('Symbol.metadata');
  return Object.hasOwn(cls, metadataKey)
    ? (Reflect.get(cls, metadataKey) as Record<PropertyKey, unknown>)[TRANSFORMER_ENTRIES]
    : undefined;
}
