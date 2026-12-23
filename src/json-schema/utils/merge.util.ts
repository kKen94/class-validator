/* Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { JsonSchema, JsonSchemaTypeName } from '../interfaces/json-schema.interface.js';

type JsonObject = Record<string, unknown>;

/** Keywords that state a lower bound: of two, the higher one holds. */
const LOWER_BOUNDS = new Set(['minimum', 'exclusiveMinimum', 'minLength', 'minItems', 'minProperties', 'minContains']);

/** Keywords that state an upper bound: of two, the lower one holds. */
const UPPER_BOUNDS = new Set(['maximum', 'exclusiveMaximum', 'maxLength', 'maxItems', 'maxProperties', 'maxContains']);

/** Keywords whose subschemas all apply to the same values, so that two of them combine into one. */
const SUBSCHEMAS = new Set(['items', 'additionalProperties', 'propertyNames']);

/** Keywords that hold a subschema per name, which apply together. */
const SUBSCHEMA_MAPS = new Set(['properties', 'patternProperties']);

/** Keywords that describe a value without constraining it: the later one replaces the earlier one, but descriptions join. */
const ANNOTATIONS = new Set([
  'title',
  'description',
  'default',
  'examples',
  'deprecated',
  'readOnly',
  'writeOnly',
  '$comment',
]);

/** Keywords that apply to values of every type, null included. The others apply to one type, and accept null. */
const ANY_TYPE_KEYWORDS = ['type', 'enum', 'const', 'not', 'allOf', 'anyOf', 'oneOf', '$ref', '$dynamicRef', 'if'];

/** The keywords of `ANY_TYPE_KEYWORDS` that null can be added to. */
const VALUE_KEYWORDS = new Set(['type', 'enum', 'const']);

const NULL_TYPE: JsonSchema = { type: 'null' };

export function isPlainObject(value: unknown): value is JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/**
 * A copy of the arrays and plain objects of a value, so that changing a schema never changes another one or the
 * object a decorator or a converter keeps. `Object.fromEntries` defines a key named `__proto__` as its own property.
 */
export function clone<T>(value: T): T {
  if (Array.isArray(value)) return value.map(clone) as T;
  if (isPlainObject(value))
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)])) as T;
  return value;
}

/**
 * Equality of JSON values, as JSON Schema compares them for `enum`, `const` and `uniqueItems`.
 */
export function deepEqual(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left)) {
    return (
      Array.isArray(right) && left.length === right.length && left.every((item, index) => deepEqual(item, right[index]))
    );
  }
  if (!isPlainObject(left) || !isPlainObject(right)) return false;
  const keys = Object.keys(left);
  return (
    keys.length === Object.keys(right).length &&
    keys.every(key => Object.hasOwn(right, key) && deepEqual(left[key], right[key]))
  );
}

function typesOf(type: unknown): JsonSchemaTypeName[] {
  return (Array.isArray(type) ? type : [type]) as JsonSchemaTypeName[];
}

/** One type as itself and several as a list, as JSON Schema writes them. */
export function typeValue(types: JsonSchemaTypeName[]): JsonSchemaTypeName | JsonSchemaTypeName[] {
  const [only, ...others] = types;
  return only !== undefined && others.length === 0 ? only : types;
}

/** The types that both lists allow: an integer is also a number. */
function intersectTypes(left: unknown, right: unknown): JsonSchemaTypeName[] {
  const rightTypes = typesOf(right);
  const result = new Set<JsonSchemaTypeName>();
  for (const type of typesOf(left)) {
    if (rightTypes.includes(type)) result.add(type);
    else if (type === 'integer' && rightTypes.includes('number')) result.add('integer');
    else if (type === 'number' && rightTypes.includes('integer')) result.add('integer');
  }
  return [...result];
}

function subschema(left: unknown, right: unknown): unknown {
  if (isPlainObject(left) && isPlainObject(right)) return intersect(left, right);
  // A boolean subschema: false accepts nothing, true everything.
  if (left === false || right === false) return false;
  return left === true ? right : left;
}

/**
 * The keywords about the items of an array that both schemas agree on when one of them describes the first items by
 * position; empty otherwise. `items` is about the items that `prefixItems` does not describe, so the two combine as one:
 * each position gets what both schemas say of it, and so do the items after them.
 */
function arrayItems(left: JsonSchema, right: JsonSchema): Pick<JsonSchema, 'prefixItems' | 'items'> {
  const positions = Math.max(left.prefixItems?.length ?? 0, right.prefixItems?.length ?? 0);
  if (positions === 0) return {};
  const at = (schema: JsonSchema, index: number): unknown => schema.prefixItems?.[index] ?? schema.items ?? true;
  return {
    prefixItems: Array.from({ length: positions }, (_, index) =>
      subschema(at(left, index), at(right, index)),
    ) as JsonSchema['prefixItems'],
    items: subschema(left.items ?? true, right.items ?? true) as JsonSchema['items'],
  };
}

function subschemaMap(left: unknown, right: unknown): JsonObject {
  const merged = new Map(Object.entries(left as JsonObject));
  for (const [key, value] of Object.entries(right as JsonObject)) {
    merged.set(key, merged.has(key) ? subschema(merged.get(key), value) : value);
  }
  return Object.fromEntries(merged);
}

/**
 * The schema of the values that both schemas accept, as the rules of a property all apply to its value. Keywords
 * that combine are combined: the types are intersected, the stricter bound holds, the subschemas of the items of arrays
 * and of `properties` are intersected in turn and `required` lists are joined. A keyword that both give with different
 * values and that cannot combine, such as two `not` or two `pattern`, goes into `allOf`, where each still applies.
 */
export function intersect(left: JsonSchema, right: JsonSchema): JsonSchema {
  const items = arrayItems(left, right);
  const merged = new Map<string, unknown>(Object.entries({ ...left, ...items }));
  merged.delete('allOf');
  const allOf: unknown[] = [];
  const addToAllOf = (item: unknown): void => {
    if (!allOf.some(other => deepEqual(other, item))) allOf.push(item);
  };
  if (Array.isArray(left.allOf)) left.allOf.forEach(addToAllOf);

  for (const [key, value] of Object.entries({ ...right, ...items })) {
    if (value === undefined) continue;
    if (key === 'allOf') {
      if (Array.isArray(value)) value.forEach(addToAllOf);
      continue;
    }
    const current = merged.get(key);
    if (current === undefined || deepEqual(current, value)) {
      merged.set(key, value);
    } else if (key === 'type') {
      const types = intersectTypes(current, value);
      // No type is left: the property accepts nothing, which the schema then says by applying both.
      if (types.length > 0) merged.set(key, typeValue(types));
      else addToAllOf({ type: value });
    } else if (key === 'enum' && Array.isArray(current) && Array.isArray(value)) {
      const common = current.filter(item => value.some(other => deepEqual(item, other)));
      if (common.length > 0) merged.set(key, common);
      else addToAllOf({ enum: value });
    } else if (LOWER_BOUNDS.has(key) && typeof current === 'number' && typeof value === 'number') {
      merged.set(key, Math.max(current, value));
    } else if (UPPER_BOUNDS.has(key) && typeof current === 'number' && typeof value === 'number') {
      merged.set(key, Math.min(current, value));
    } else if (key === 'uniqueItems') {
      merged.set(key, current === true || value === true);
    } else if (key === 'required' && Array.isArray(current) && Array.isArray(value)) {
      merged.set(key, [...new Set([...(current as unknown[]), ...(value as unknown[])])]);
    } else if (SUBSCHEMAS.has(key)) {
      merged.set(key, subschema(current, value));
    } else if (SUBSCHEMA_MAPS.has(key) && isPlainObject(current) && isPlainObject(value)) {
      merged.set(key, subschemaMap(current, value));
    } else if (key === 'description' && typeof current === 'string' && typeof value === 'string') {
      merged.set(key, `${current}\n${value}`);
    } else if (ANNOTATIONS.has(key)) {
      merged.set(key, value);
    } else {
      addToAllOf({ [key]: value });
    }
  }

  if (allOf.length > 0) merged.set('allOf', allOf);
  return Object.fromEntries(merged);
}

/**
 * The schema with the keywords of a `@JSONSchema` object over it: nested objects merge, other values replace, and
 * `required` lists are joined, so that a decorator can add a required property without repeating the others.
 */
export function override(schema: JsonSchema, overrides: JsonSchema): JsonSchema {
  const merged = new Map<string, unknown>(Object.entries(schema));
  for (const [key, value] of Object.entries(overrides)) {
    const current = merged.get(key);
    if (isPlainObject(current) && isPlainObject(value)) {
      merged.set(key, override(current, value));
    } else if (key === 'required' && Array.isArray(current) && Array.isArray(value)) {
      merged.set(key, [...new Set([...(current as unknown[]), ...(value as unknown[])])]);
    } else {
      merged.set(key, clone(value));
    }
  }
  return Object.fromEntries(merged);
}

/**
 * The schema that also accepts null, for a property that `@IsOptional()` or `skipMissingProperties` lets be null.
 */
export function allowNull(schema: JsonSchema): JsonSchema {
  // Rejecting null no longer matters once null is accepted: the value is valid either way.
  const { not, ...withoutNot } = schema;
  const rest: JsonSchema = not !== undefined && deepEqual(not, NULL_TYPE) ? withoutNot : schema;
  if (!ANY_TYPE_KEYWORDS.some(keyword => keyword in rest)) return rest;

  const onlyTypeAndValues = ANY_TYPE_KEYWORDS.every(keyword => VALUE_KEYWORDS.has(keyword) || !(keyword in rest));
  if (onlyTypeAndValues && !('enum' in rest && 'const' in rest)) {
    const result = new Map<string, unknown>(Object.entries(rest));
    if (rest.type !== undefined) {
      const types = typesOf(rest.type);
      result.set('type', types.includes('null') ? rest.type : [...types, 'null']);
    }
    if (Array.isArray(rest.enum) && !rest.enum.includes(null)) result.set('enum', [...rest.enum, null]);
    if ('const' in rest) {
      result.delete('const');
      result.set('enum', rest.const === null ? [null] : [rest.const, null]);
    }
    return Object.fromEntries(result);
  }

  // The annotations stay outside, where documentation tools look for them.
  const entries = Object.entries(rest);
  const annotations = entries.filter(([key]) => ANNOTATIONS.has(key));
  const assertions = entries.filter(([key]) => !ANNOTATIONS.has(key));
  // To a union and nothing else, null is one more alternative.
  const isUnion = assertions.length === 1 && Array.isArray(rest.anyOf);
  const alternatives = isUnion ? (rest.anyOf as unknown[]) : [Object.fromEntries(assertions)];
  return Object.fromEntries([...annotations, ['anyOf', [...alternatives, NULL_TYPE]]]);
}
