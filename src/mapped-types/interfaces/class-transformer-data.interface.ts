// The data that @kken94/class-transformer keeps for other libraries, as its README documents it: copies of its types,
// since this package does not depend on it.

/**
 * The record of a class-transformer decorator: its `propertyName`, undefined for a decorator of the class itself, its
 * `options`, and the other fields of its kind, which the mapped types copy whole without reading them.
 */
export interface ClassTransformerRecord {
  readonly propertyName?: string;
  readonly [field: string]: unknown;
}

/** The kinds of class-transformer decorators: `@Type()`, `@Transform()`, `@Expose()` and `@Exclude()`. */
export type ClassTransformerKind = 'type' | 'transform' | 'expose' | 'exclude';

/**
 * The metadata that every copy of class-transformer 1.x loaded in one process shares, under
 * `Symbol.for('@kken94/class-transformer.metadata-storage.v1')` of the global object: what its decorators applied with
 * `experimentalDecorators` added, by class and then by property. Readers use only `get` on the maps.
 */
export interface ClassTransformerSharedData {
  /** The version of the shape: 1 in every 1.x release. */
  readonly version: 1;
  readonly types: ReadonlyMap<unknown, ReadonlyMap<string, ClassTransformerRecord>>;
  /** The records of `@Transform()` of each property, in the order the decorators were applied. */
  readonly transforms: ReadonlyMap<unknown, ReadonlyMap<string, readonly ClassTransformerRecord[]>>;
  /** The key undefined holds the record of the decorator of the class itself. */
  readonly exposes: ReadonlyMap<unknown, ReadonlyMap<string | undefined, ClassTransformerRecord>>;
  readonly excludes: ReadonlyMap<unknown, ReadonlyMap<string | undefined, ClassTransformerRecord>>;
}

/**
 * A class-transformer decorator as a standard decorator records it, in a list under
 * `Symbol.for('@kken94/class-transformer.decorator-entries.v1')` of the decorator metadata of its class, in the order
 * the decorators were applied. The mapped types write such entries on the classes they make.
 */
export interface ClassTransformerEntry {
  readonly kind: ClassTransformerKind;
  /** The record of the decorator, without its class. */
  readonly metadata: ClassTransformerRecord;
}
