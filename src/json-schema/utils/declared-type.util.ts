/* Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import type {
  ClassTransformerTypeMetadata,
  JsonSchema,
  JsonSchemaOptions,
} from '../interfaces/json-schema.interface.js';

type ReflectWithMetadata = typeof Reflect & {
  getMetadata?: (metadataKey: string, target: object, propertyKey: string) => unknown;
};

/**
 * The type a property was declared with, from the `design:type` metadata that TypeScript emits with
 * `emitDecoratorMetadata` and `experimentalDecorators`. It needs a `Reflect.getMetadata` polyfill, such as
 * reflect-metadata, which the application loads: the library does not depend on one. Standard decorators emit no
 * such metadata.
 */
export function getDesignType(target: AnyClass, propertyName: string): unknown {
  const reflect = Reflect as ReflectWithMetadata;
  if (typeof reflect.getMetadata !== 'function') return undefined;
  return reflect.getMetadata('design:type', target.prototype as object, propertyName);
}

/**
 * The `@Type` metadata of a property, when the options give class-transformer's storage.
 */
export function getTypeMetadata(
  options: JsonSchemaOptions,
  target: AnyClass,
  propertyName: string,
): ClassTransformerTypeMetadata | undefined {
  return options.classTransformerMetadataStorage?.findTypeMetadata(target, propertyName);
}

/**
 * The type that holds the value of a property: the collection given to `@Type`, then the declared type.
 */
export function getDeclaredType(options: JsonSchemaOptions, target: AnyClass, propertyName: string): unknown {
  const typeMetadata = getTypeMetadata(options, target, propertyName);
  return typeMetadata?.options?.collection ?? typeMetadata?.reflectedType ?? getDesignType(target, propertyName);
}

function extendsType(type: unknown, base: abstract new (...args: never[]) => unknown): boolean {
  return typeof type === 'function' && (type === base || type.prototype instanceof base);
}

/** The collections that a rule with `each: true` takes. */
export type CollectionKind = 'array' | 'set' | 'map';

/**
 * How the declared type of a property holds its value: as a collection, as a single value, or unknown when the type is
 * missing or is Object, which TypeScript emits for records, unions and interfaces alike.
 */
export function propertyKind(
  options: JsonSchemaOptions,
  target: AnyClass,
  propertyName: string,
): CollectionKind | 'value' | undefined {
  const type = getDeclaredType(options, target, propertyName);
  if (typeof type !== 'function' || type === Object) return undefined;
  if (extendsType(type, Map)) return 'map';
  if (extendsType(type, Set)) return 'set';
  if (extendsType(type, Array)) return 'array';
  return 'value';
}

/**
 * The schema of a collection of values that `item` describes. A Map or a record becomes an object with the values in
 * `additionalProperties`, a Set an array of unique items, and anything else an array. An empty item schema is left
 * out, since it accepts any item.
 */
export function collectionSchema(kind: CollectionKind | 'record', item: JsonSchema): JsonSchema {
  const hasItem = Object.keys(item).length > 0;
  if (kind === 'map' || kind === 'record') {
    return hasItem ? { type: 'object', additionalProperties: item } : { type: 'object' };
  }
  const schema: JsonSchema = kind === 'set' ? { type: 'array', uniqueItems: true } : { type: 'array' };
  if (hasItem) schema.items = item;
  return schema;
}
