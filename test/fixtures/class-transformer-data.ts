import type { AnyClass } from '../../src';

// Where @kken94/class-transformer keeps its metadata, as its README documents it for other libraries: the tests use its
// decorators, and read or replace what they leave there.

/** The key of the data that class-transformer 2.x shares on the global object. */
export const SHARED_DATA_KEY = Symbol.for('@kken94/class-transformer.metadata-storage.v2');

/** The key of the entries of class-transformer 2.x in the decorator metadata of a class. */
export const ENTRIES_KEY = Symbol.for('@kken94/class-transformer.decorator-entries.v2');

/** The keys of class-transformer 1.x, which keeps its metadata in another shape. */
export const EARLIER_SHARED_DATA_KEY = Symbol.for('@kken94/class-transformer.metadata-storage.v1');
export const EARLIER_ENTRIES_KEY = Symbol.for('@kken94/class-transformer.decorator-entries.v1');

/** An entry of class-transformer: the metadata of one decorator. */
export interface TransformerEntry {
  readonly kind: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const METADATA_KEY = (Symbol as { metadata?: symbol }).metadata ?? Symbol.for('Symbol.metadata');

/** The own decorator metadata of a class; undefined when it has none. */
function ownMetadata(cls: AnyClass): Record<PropertyKey, unknown> | undefined {
  return Object.hasOwn(cls, METADATA_KEY)
    ? (Reflect.get(cls, METADATA_KEY) as Record<PropertyKey, unknown>)
    : undefined;
}

/** The entries of class-transformer that a class has in its own decorator metadata. */
export function transformerEntriesOf(cls: AnyClass): readonly TransformerEntry[] | undefined {
  return ownMetadata(cls)?.[ENTRIES_KEY] as readonly TransformerEntry[] | undefined;
}

/** Gives a class a value under a key of its own decorator metadata, as standard decorators do. */
export function setMetadata(cls: AnyClass, key: symbol, value: unknown): void {
  const metadata = ownMetadata(cls) ?? (Object.create(null) as Record<PropertyKey, unknown>);
  metadata[key] = value;
  Object.defineProperty(cls, METADATA_KEY, { value: metadata, writable: true, enumerable: true, configurable: true });
}

/** Runs a function while a key of the global object holds a value, or is not there when the value is undefined. */
export function withGlobal(key: symbol, value: unknown, run: () => void): void {
  const original = Object.getOwnPropertyDescriptor(globalThis, key);
  if (value === undefined) Reflect.deleteProperty(globalThis, key);
  else Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
  try {
    run();
  } finally {
    Reflect.deleteProperty(globalThis, key);
    if (original !== undefined) Object.defineProperty(globalThis, key, original);
  }
}
