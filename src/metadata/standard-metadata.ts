import type { AnyClass } from '../interfaces/class-constructor.type.js';
import type { ValidationMetadataArgs } from '../interfaces/validation-metadata-args.interface.js';
import { insertAtPlace, setPlace } from './rule-places.js';

const SymbolWithMetadata = Symbol as SymbolConstructor & { metadata?: symbol };

// TypeScript gives standard decorators their metadata only if Symbol.metadata exists when the class is defined, and
// Node.js 22 to 26 do not define it. Babel and esbuild fall back to the same registered symbol, and class-transformer
// defines it the same way. The decorators import this module for a value: the package declares "sideEffects": false,
// so bundlers may drop a module that is only imported for its side effects.
SymbolWithMetadata.metadata ??= Symbol.for('Symbol.metadata');

/** The key of the decorator metadata of classes, for the classes that this library gives metadata to. */
const METADATA: symbol = SymbolWithMetadata.metadata;

/**
 * The key of the rules of this library in the decorator metadata of a class. It is this fork's own, so that upstream
 * class-validator never reads them, and versioned, so that a later major version can change their shape.
 */
export const ENTRIES: symbol = Symbol.for('@kken94/class-validator.decorator-entries.v1');

/**
 * A rule as a standard decorator records it. The decorator cannot know its class: the storage adds it when it first
 * looks the class up.
 */
export type StandardEntry = Omit<ValidationMetadataArgs, 'target'>;

type MetadataObject = Record<PropertyKey, unknown>;

/**
 * The list that the class being defined keeps in its decorator metadata under a key, created when it has none.
 */
function ownList(decorator: string, context: DecoratorContext, key: symbol): unknown[] {
  const metadata: MetadataObject | undefined = context.metadata;
  if (metadata === undefined) {
    throw new TypeError(
      `${decorator} needs decorator metadata, which the class did not get: compile it with TypeScript 5.2 or later, ` +
        'or with experimentalDecorators, and load @kken94/class-validator before it is defined.',
    );
  }
  // The metadata object of a subclass inherits from the one of its parent: never add to the list of the parent.
  if (!Object.hasOwn(metadata, key)) metadata[key] = [];
  return metadata[key] as unknown[];
}

/**
 * Adds an entry to a list that the class being defined keeps in its decorator metadata under a key.
 */
export function addToDecoratorMetadata(
  decorator: string,
  context: DecoratorContext,
  key: symbol,
  entry: unknown,
): void {
  ownList(decorator, context, key).push(entry);
}

/**
 * The value that the decorator metadata of a class itself, not that of its ancestors, holds under a key; undefined when
 * it holds none.
 */
export function getOwnMetadataValue(target: AnyClass, key: symbol): unknown {
  if (!Object.hasOwn(target, METADATA)) return undefined;
  const metadata: unknown = Reflect.get(target, METADATA);
  if (typeof metadata !== 'object' || metadata === null || !Object.hasOwn(metadata, key)) return undefined;
  return Reflect.get(metadata, key);
}

function isList(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

/**
 * The list that the decorators of this class itself, not those of its ancestors, keep under a key of its decorator
 * metadata. Undefined while the class has no decorator metadata of its own: it has no standard decorators, or it is
 * still being defined.
 */
export function getOwnDecoratorMetadata(target: AnyClass, key: symbol): readonly unknown[] | undefined {
  const metadataKey = SymbolWithMetadata.metadata;
  if (metadataKey === undefined || !Object.hasOwn(target, metadataKey)) return undefined;
  const metadata: unknown = Reflect.get(target, metadataKey);
  if (typeof metadata !== 'object' || metadata === null || !Object.hasOwn(metadata, key)) return [];
  const list: unknown = Reflect.get(metadata, key);
  if (!isList(list)) {
    throw new TypeError(
      `The decorator metadata of ${target.name || 'a class'} holds a value under ${String(key)} that this copy of ` +
        'class-validator cannot read: load copies of one major version only.',
    );
  }
  return list;
}

/**
 * Adds a rule to the decorator metadata of the class being defined, at the place of its decorator among the rules of
 * its property: the list holds the rules in the order they run.
 */
export function addStandardEntry(
  decorator: string,
  context: DecoratorContext,
  entry: StandardEntry,
  place: number,
): void {
  setPlace(entry, place);
  insertAtPlace(ownList(decorator, context, ENTRIES) as StandardEntry[], entry);
}

/**
 * The rules that standard decorators added to this class itself, not to its ancestors. Undefined while the class has
 * no decorator metadata of its own: it has no standard decorators, or it is still being defined.
 */
export function getOwnStandardEntries(target: AnyClass): readonly StandardEntry[] | undefined {
  return getOwnDecoratorMetadata(target, ENTRIES) as readonly StandardEntry[] | undefined;
}

/**
 * Gives a class decorator metadata of its own, as TypeScript gives the classes it compiles with standard decorators: an
 * object without a prototype that holds each non-empty list given under its key. The libraries that own the keys read
 * the lists as the entries of decorators, as they read those of the decorators of a class.
 */
export function defineDecoratorMetadata(target: AnyClass, lists: ReadonlyMap<symbol, readonly unknown[]>): void {
  const metadata = Object.create(null) as MetadataObject;
  for (const [key, list] of lists) if (list.length > 0) metadata[key] = [...list];
  Object.defineProperty(target, METADATA, {
    value: metadata,
    writable: true,
    enumerable: true,
    configurable: true,
  });
}
