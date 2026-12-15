/* Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import { getLegacyMember, getPropertyName, isDecoratorContext } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { addToDecoratorMetadata, getOwnDecoratorMetadata } from '../../metadata/standard-metadata.js';
import type { DecoratorSchema } from '../interfaces/json-schema.interface.js';

/**
 * The key of the schemas of `@JSONSchema`: in the decorator metadata of a class with standard decorators, and on
 * globalThis with `experimentalDecorators`, so that the ESM and the CommonJS builds share them.
 */
const SCHEMAS = Symbol.for('@kken94/class-validator.json-schema.v1');

/** A schema that `@JSONSchema` added to a class, or to one of its properties. */
interface SchemaEntry {
  readonly propertyName: string | undefined;
  readonly schema: DecoratorSchema;
}

/**
 * The decorator of `@JSONSchema`, for classes and for fields, `accessor` fields, getters and setters. It works with
 * the standard decorators of TypeScript 5.2 and later, and with `experimentalDecorators`.
 */
export interface SchemaDecorator extends MemberDecorator {
  (target: AnyClass, context?: ClassDecoratorContext): void;
}

function legacyEntries(): WeakMap<AnyClass, SchemaEntry[]> {
  const holder = globalThis as typeof globalThis & Record<symbol, WeakMap<AnyClass, SchemaEntry[]> | undefined>;
  return (holder[SCHEMAS] ??= new WeakMap());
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
  return decorate as SchemaDecorator;
}

/**
 * The `@JSONSchema` entries of a class itself, in the order the decorators ran.
 */
function ownEntries(target: AnyClass): readonly SchemaEntry[] {
  const standard = (getOwnDecoratorMetadata(target, SCHEMAS) ?? []) as readonly SchemaEntry[];
  return [...(legacyEntries().get(target) ?? []), ...standard];
}

/** The schemas that `@JSONSchema` gave a class itself and each of its properties. */
interface OwnSchemas {
  readonly classSchemas: DecoratorSchema[];
  readonly propertySchemas: Map<string, DecoratorSchema[]>;
}

/**
 * The schemas of `@JSONSchema` for a class: its own class schemas, and for each property the schemas of the nearest
 * class in its hierarchy that has some. One instance serves one generation, which reads each class once.
 */
export class DecoratorSchemas {
  readonly #cache = new Map<AnyClass, OwnSchemas>();

  #own(target: AnyClass): OwnSchemas {
    let own = this.#cache.get(target);
    if (own === undefined) {
      own = { classSchemas: [], propertySchemas: new Map() };
      for (const { propertyName, schema } of ownEntries(target)) {
        if (propertyName === undefined) own.classSchemas.push(schema);
        else own.propertySchemas.set(propertyName, [...(own.propertySchemas.get(propertyName) ?? []), schema]);
      }
      this.#cache.set(target, own);
    }
    return own;
  }

  classSchemas(target: AnyClass): readonly DecoratorSchema[] {
    return this.#own(target).classSchemas;
  }

  propertySchemas(target: AnyClass, propertyName: string): readonly DecoratorSchema[] {
    for (
      let current: unknown = target;
      typeof current === 'function' && current !== Function.prototype;
      current = Object.getPrototypeOf(current)
    ) {
      const schemas = this.#own(current as AnyClass).propertySchemas.get(propertyName);
      if (schemas) return schemas;
    }
    return [];
  }
}
