/* Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import type { JsonSchema } from '../interfaces/json-schema.interface.js';
import { deepEqual } from './merge.util.js';

/** A property of a class, with the place it takes in plain objects and its schema. */
export interface PlacedProperty {
  /** The name of the property in the class. */
  readonly property: string;
  /** The keys that lead to its value in plain objects: its name there, or the path of `@Expose({ path })`. */
  readonly path: readonly string[];
  /** Whether the naming policy gives it its name. */
  readonly isNamedByPolicy: boolean;
  readonly schema: JsonSchema;
  readonly required: boolean;
  /** Whether class-transformer may leave it out of the objects that it writes, whatever its rules say. */
  readonly mayBeLeftOut: boolean;
}

/** A place in plain objects, which holds the value of a property, an object that paths go through, or both. */
interface PlaceNode {
  /** The property that took the place first. */
  readonly owner: PlacedProperty;
  /** The schemas of the properties whose value the place holds. */
  schemas: JsonSchema[];
  required: boolean;
  /** The places in the object that paths go through here; undefined when none does. */
  children: Map<string, PlaceNode> | undefined;
}

/** The error of two properties that take one place in plain objects, as class-transformer words it. */
function samePlaceError(target: AnyClass, first: string, second: string, place: string): TypeError {
  return new TypeError(
    `The properties ${first} and ${second} of ${target.name} take one place in plain objects, ${place}: give one of ` +
      'them another name or path with @Expose.',
  );
}

/** The keyword that joins the schemas of a place: a value that is read fills every property, one that is written is of one. */
type JoinKeyword = 'allOf' | 'anyOf';

function schemaOfPlace({ schemas, children }: PlaceNode, join: JoinKeyword): JsonSchema {
  const all = children === undefined ? schemas : [...schemas, objectSchema(children, join)];
  const different = all.filter((schema, index) => all.findIndex(other => deepEqual(other, schema)) === index);
  const [first] = different;
  return different.length === 1 && first !== undefined ? first : { [join]: different };
}

/** The `properties` and `required` keywords of an object whose places are given. */
function objectKeywords(
  places: ReadonlyMap<string, PlaceNode>,
  join: JoinKeyword,
): Pick<JsonSchema, 'properties' | 'required'> {
  // fromEntries defines the keys, so that a key such as __proto__ stays a property.
  const properties = Object.fromEntries([...places].map(([key, node]) => [key, schemaOfPlace(node, join)]));
  const required = [...places].filter(([, node]) => node.required).map(([key]) => key);
  return required.length > 0 ? { properties, required } : { properties };
}

function objectSchema(places: ReadonlyMap<string, PlaceNode>, join: JoinKeyword): JsonSchema {
  return { type: 'object', ...objectKeywords(places, join) };
}

/**
 * The `properties` and `required` keywords of the schema of a class, each property at its place in plain objects: under
 * its name, or in the objects that the path of `@Expose({ path })` goes through, which are required when a property
 * under them is.
 *
 * In a plain object that a class is made from, one value may fill several properties: it then has the schemas of all of
 * them. In one that a class is written to, the last property that writes a name wins: the place has the schemas of the
 * properties before it only when the last one may be left out. Two paths cannot meet there: they throw the TypeError of
 * class-transformer. So do two properties to which the naming policy gives one name, either way.
 *
 * @param target - The class, which the error names.
 * @param placed - The properties, in the order of the schema.
 * @param direction - Whether the plain objects are read or written.
 */
export function placeProperties(
  target: AnyClass,
  placed: readonly PlacedProperty[],
  direction: 'input' | 'output',
): Pick<JsonSchema, 'properties' | 'required'> {
  const isWritten = direction === 'output';
  const root = new Map<string, PlaceNode>();
  for (const owner of placed) {
    const { property, path, isNamedByPolicy, schema, required, mayBeLeftOut } = owner;
    let level = root;
    for (const [index, key] of path.entries()) {
      const isLast = index === path.length - 1;
      const taken = level.get(key);
      // A value written at a place leaves no room for an object there, nor for another value at the end of a path.
      const clashes = isLast ? taken?.children !== undefined || path.length > 1 : taken?.children === undefined;
      if (taken !== undefined && ((isNamedByPolicy && taken.owner.isNamedByPolicy) || (isWritten && clashes))) {
        throw samePlaceError(target, taken.owner.property, property, path.slice(0, index + 1).join('.'));
      }
      const node = taken ?? { owner, schemas: [], required: false, children: undefined };
      level.set(key, node);
      if (isLast) {
        node.schemas = isWritten && !mayBeLeftOut ? [schema] : [...node.schemas, schema];
        node.required = required || (!isWritten && node.required);
      } else {
        node.required ||= required;
        level = node.children ??= new Map<string, PlaceNode>();
      }
    }
  }
  return objectKeywords(root, isWritten ? 'anyOf' : 'allOf');
}
