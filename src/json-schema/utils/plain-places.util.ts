/* Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import type { JsonSchema } from '../interfaces/json-schema.interface.js';

/** A property of a class, with the place it takes in plain objects and its schema. */
export interface PlacedProperty {
  /** The name of the property in the class. */
  readonly property: string;
  /** The keys that lead to its value in plain objects: its name, or the path of `@Expose({ path })`. */
  readonly place: readonly string[];
  readonly schema: JsonSchema;
  readonly required: boolean;
}

/** A place in plain objects, which a property took: its value, or an object that holds the values of paths. */
interface PlaceNode {
  /** The property that took the place first. */
  readonly owner: string;
  schema: JsonSchema;
  required: boolean;
  /** The places under an object that paths go through; undefined for the value of a property. */
  readonly children: Map<string, PlaceNode> | undefined;
}

/** The error of two properties that take one place in plain objects, as class-transformer words it. */
function samePlaceError(target: AnyClass, first: string, second: string, place: string): TypeError {
  return new TypeError(
    `The properties ${first} and ${second} of ${target.name} take one place in plain objects, ${place}: give one of ` +
      'them another name or path with @Expose.',
  );
}

/** The `properties` and `required` keywords of an object whose places are given. */
function objectKeywords(places: ReadonlyMap<string, PlaceNode>): Pick<JsonSchema, 'properties' | 'required'> {
  // fromEntries defines the keys, so that a key such as __proto__ stays a property.
  const properties = Object.fromEntries(
    [...places].map(([key, node]) => [key, node.children === undefined ? node.schema : objectSchema(node.children)]),
  );
  const required = [...places].filter(([, node]) => node.required).map(([key]) => key);
  return required.length > 0 ? { properties, required } : { properties };
}

function objectSchema(places: ReadonlyMap<string, PlaceNode>): JsonSchema {
  return { type: 'object', ...objectKeywords(places) };
}

/**
 * The `properties` and `required` keywords of the schema of a class, each property at its place in plain objects:
 * under its name, or in the objects that the path of `@Expose({ path })` goes through, which are required when a
 * property under them is. Two properties at one place throw the TypeError of class-transformer; two with one name
 * replace each other unless `uniqueNames` is set, as class-transformer does without a naming policy.
 *
 * @param target - The class, which the error names.
 * @param placed - The properties, in the order of the schema.
 * @param uniqueNames - Whether two properties with one name throw, as under a naming policy.
 */
export function placeProperties(
  target: AnyClass,
  placed: readonly PlacedProperty[],
  uniqueNames: boolean,
): Pick<JsonSchema, 'properties' | 'required'> {
  const root = new Map<string, PlaceNode>();
  for (const { property, place, schema, required } of placed) {
    let level = root;
    for (const [index, key] of place.entries()) {
      const node = level.get(key);
      const last = index === place.length - 1;
      // A path goes through objects only; a value takes a free place, or replaces a value of the same name.
      const clash = last
        ? node?.children !== undefined || place.length > 1 || uniqueNames
        : node?.children === undefined;
      if (node !== undefined && clash) {
        throw samePlaceError(target, node.owner, property, place.slice(0, index + 1).join('.'));
      }
      if (last) {
        level.set(key, { owner: node?.owner ?? property, schema, required, children: undefined });
      } else {
        const object = node ?? { owner: property, schema: {}, required: false, children: new Map() };
        object.required ||= required;
        level.set(key, object);
        level = object.children as Map<string, PlaceNode>;
      }
    }
  }
  return objectKeywords(root);
}
