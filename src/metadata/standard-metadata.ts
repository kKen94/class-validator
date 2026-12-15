import type { AnyClass } from '../interfaces/class-constructor.type.js';
import type { ValidationMetadataArgs } from '../interfaces/validation-metadata-args.interface.js';

const SymbolWithMetadata = Symbol as SymbolConstructor & { metadata?: symbol };

// TypeScript gives standard decorators their metadata only if Symbol.metadata exists when the class is defined, and
// Node.js 22 to 26 do not define it. Babel and esbuild fall back to the same registered symbol, and class-transformer
// defines it the same way. The decorators import this module for a value: the package declares "sideEffects": false,
// so bundlers may drop a module that is only imported for its side effects.
SymbolWithMetadata.metadata ??= Symbol.for('Symbol.metadata');

/**
 * The key of the rules of this library in the decorator metadata of a class. It is this fork's own, so that upstream
 * class-validator never reads them, and versioned, so that a later major version can change their shape.
 */
const ENTRIES = Symbol.for('@kken94/class-validator.decorator-entries.v1');

/**
 * A rule as a standard decorator records it. The decorator cannot know its class: the storage adds it when it first
 * looks the class up.
 */
export type StandardEntry = Omit<ValidationMetadataArgs, 'target'>;

type MetadataObject = Record<PropertyKey, unknown>;

/**
 * Adds an entry to a list that the class being defined keeps in its decorator metadata under a key.
 */
export function addToDecoratorMetadata(
  decorator: string,
  context: DecoratorContext,
  key: symbol,
  entry: unknown
): void {
  const metadata: MetadataObject | undefined = context.metadata;
  if (metadata === undefined) {
    throw new TypeError(
      `${decorator} needs decorator metadata, which the class did not get: compile it with TypeScript 5.2 or later, ` +
        'or with experimentalDecorators, and load @kken94/class-validator before it is defined.'
    );
  }
  // The metadata object of a subclass inherits from the one of its parent: never add to the list of the parent.
  if (!Object.hasOwn(metadata, key)) metadata[key] = [];
  (metadata[key] as unknown[]).push(entry);
}

/**
 * The list that the decorators of this class itself, not those of its ancestors, keep under a key of its decorator
 * metadata. Undefined while the class has no decorator metadata of its own: it has no standard decorators, or it is
 * still being defined.
 */
export function getOwnDecoratorMetadata(target: AnyClass, key: symbol): readonly unknown[] | undefined {
  const metadataKey = SymbolWithMetadata.metadata;
  if (metadataKey === undefined || !Object.hasOwn(target, metadataKey)) return undefined;
  const metadata = (target as unknown as Record<symbol, MetadataObject | null>)[metadataKey];
  if (!metadata || !Object.hasOwn(metadata, key)) return [];
  return metadata[key] as unknown[];
}

/**
 * Adds a rule to the decorator metadata of the class being defined.
 */
export function addStandardEntry(decorator: string, context: DecoratorContext, entry: StandardEntry): void {
  addToDecoratorMetadata(decorator, context, ENTRIES, entry);
}

/**
 * The rules that standard decorators added to this class itself, not to its ancestors. Undefined while the class has
 * no decorator metadata of its own: it has no standard decorators, or it is still being defined.
 */
export function getOwnStandardEntries(target: AnyClass): readonly StandardEntry[] | undefined {
  return getOwnDecoratorMetadata(target, ENTRIES) as readonly StandardEntry[] | undefined;
}
