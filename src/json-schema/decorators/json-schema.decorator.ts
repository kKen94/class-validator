/* Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import { getLegacyMember, getPropertyName, isDecoratorContext } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { addToDecoratorMetadata, getOwnDecoratorMetadata } from '../../metadata/standard-metadata.js';
import { getGlobalSlot } from '../../utils/global-slot.util.js';
import type { SchemaEntry } from '../interfaces/decorator-schemas.interface.js';
import type { DecoratorSchema } from '../interfaces/json-schema.interface.js';

/**
 * The key of the schemas of `@JSONSchema`: in the decorator metadata of a class with standard decorators, and on
 * globalThis with `experimentalDecorators`, so that the ESM and the CommonJS builds share them.
 */
export const SCHEMAS: symbol = Symbol.for('@kken94/class-validator.json-schema.v1');

/**
 * The decorator of `@JSONSchema`, for classes and for fields, `accessor` fields, getters and setters. It works with
 * the standard decorators of TypeScript 5.2 and later, and with `experimentalDecorators`.
 */
export interface SchemaDecorator extends MemberDecorator {
  (target: AnyClass, context?: ClassDecoratorContext): void;
}

/** Tells the store of the schemas, which another copy of the library may have created: WeakMap is the same class. */
function isSchemaStore(value: unknown): value is WeakMap<AnyClass, SchemaEntry[]> {
  return value instanceof WeakMap;
}

/**
 * The schemas of the classes decorated with `experimentalDecorators`, by class: plain data, which every copy of this
 * major version loaded in one process shares.
 */
function legacyEntries(): WeakMap<AnyClass, SchemaEntry[]> {
  return getGlobalSlot(
    SCHEMAS,
    value => (isSchemaStore(value) ? value : undefined),
    () => new WeakMap<AnyClass, SchemaEntry[]>(),
  );
}

function addLegacyEntry(target: AnyClass, entry: SchemaEntry): void {
  const entries = legacyEntries();
  const list = entries.get(target);
  if (list) list.push(entry);
  else entries.set(target, [entry]);
}

/**
 * Adds keywords to the schema of a class or of a property. An object is merged into the schema that the validation
 * rules give; a function gets that schema and the options of the generation, and returns the schema to use.
 *
 * A property schema of a subclass replaces the one its parent gives the same property. A class schema applies to that
 * class only, not to its subclasses, so that a title or an example never describes another class.
 */
export function JSONSchema(schema: DecoratorSchema): SchemaDecorator {
  const decorator = '@JSONSchema()';
  const decorate = (target: unknown, key?: unknown, descriptor?: unknown): void => {
    if (isDecoratorContext(key)) {
      const propertyName = key.kind === 'class' ? undefined : getPropertyName(decorator, key);
      addToDecoratorMetadata(decorator, key, SCHEMAS, { propertyName, schema } satisfies SchemaEntry);
    } else if (key === undefined && typeof target === 'function') {
      addLegacyEntry(target as AnyClass, { propertyName: undefined, schema });
    } else {
      const member = getLegacyMember(decorator, target, key, descriptor);
      addLegacyEntry(member.target, { propertyName: member.propertyName, schema });
    }
  };
  // One implementation serves both decorator implementations; the signatures say which arguments each passes.
  return decorate;
}

/**
 * The `@JSONSchema` entries of a class itself, in the order the decorators ran.
 */
export function ownEntries(target: AnyClass): readonly SchemaEntry[] {
  const standard = (getOwnDecoratorMetadata(target, SCHEMAS) ?? []) as readonly SchemaEntry[];
  return [...(legacyEntries().get(target) ?? []), ...standard];
}
