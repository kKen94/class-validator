import type { AnyClass } from '../../interfaces/class-constructor.type.js';

// The data that @kken94/class-transformer keeps for other libraries, as its README documents it: copies of its types,
// which the declarations of this package cannot name, since it is an optional peer dependency.

/**
 * What a class-transformer decorator records: its `propertyName`, undefined for a decorator of the class itself, its
 * `options`, and the other fields of its kind, which the mapped types copy whole without reading them.
 */
interface ClassTransformerRecord {
  readonly propertyName?: string;
  readonly options: Readonly<Record<string, unknown>>;
  readonly [field: string]: unknown;
}

/** The kinds of class-transformer decorators that a property takes. */
export type ClassTransformerKind = 'type' | 'expose' | 'exclude' | 'transform';

/**
 * A class-transformer decorator, as the shared data and the decorator metadata of a class both keep it. The mapped types
 * write such entries on the classes they make.
 */
export interface ClassTransformerEntry {
  readonly kind: ClassTransformerKind | 'discriminator';
  readonly metadata: ClassTransformerRecord;
}

/**
 * The metadata that every copy of class-transformer 2.x loaded in one process shares, under
 * `Symbol.for('@kken94/class-transformer.metadata-storage.v2')` of the global object: what its decorators applied with
 * `experimentalDecorators` recorded. The entries of a class are in the order in which its decorators were applied, and
 * so are those that standard decorators leave under `Symbol.for('@kken94/class-transformer.decorator-entries.v2')` of
 * its decorator metadata.
 */
export interface ClassTransformerSharedData {
  /** The version of the shape: 2 in every 2.x release. */
  readonly version: 2;
  /** The entries of each class itself, without those of its ancestors. */
  readonly entries: { get(cls: AnyClass): unknown };
}
