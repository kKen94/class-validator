/* Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { ValidationMetadata } from '../../metadata/validation-metadata.js';
import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { getDeclaredType, getDesignType, getTypeMetadata, propertyKind } from '../utils/declared-type.util.js';
import { intersect, typeValue } from '../utils/merge.util.js';
import { constraintOf, finite } from '../utils/rule-constraints.util.js';
import { stringConverters } from './string-converters.constant.js';
import type {
  ClassTransformerTypeMetadata,
  JsonSchema,
  JsonSchemaTypeName,
  SchemaConverter,
  SchemaConverterContext,
  SchemaConverters,
} from '../interfaces/json-schema.interface.js';

// The keys are the names of the decorators, written out rather than imported from them, so that this entry point
// loads none of the validators. A test checks that every name the decorators export has a converter.

type JsonPrimitive = string | number | boolean | null;

function listOf(metadata: ValidationMetadata, index: number): unknown[] {
  const list = constraintOf(metadata, index);
  return Array.isArray(list) ? (list as unknown[]) : [];
}

/** Values that JSON can carry, and that the validators compare with ===, as JSON Schema compares them. */
function isJsonPrimitive(value: unknown): value is JsonPrimitive {
  return (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  );
}

function jsonPrimitives(values: unknown[]): JsonPrimitive[] {
  return [...new Set(values.filter(isJsonPrimitive))];
}

function typeOf(value: JsonPrimitive): JsonSchemaTypeName {
  if (value === null) return 'null';
  if (typeof value === 'number') return Number.isInteger(value) ? 'integer' : 'number';
  return typeof value === 'string' ? 'string' : 'boolean';
}

/** The type of a list of values: integer when they all are, number when some are not. */
function typeOfAll(values: JsonPrimitive[]): JsonSchemaTypeName | JsonSchemaTypeName[] {
  const types = new Set(values.map(typeOf));
  if (types.has('number')) types.delete('integer');
  return typeValue([...types]);
}

/**
 * A date as JSON carries it to the validators of Date objects: an RFC 3339 date-time, the string that
 * class-transformer's `@Type(() => Date)` turns into a Date.
 */
const dateTime = (): JsonSchema => ({ type: 'string', format: 'date-time' });

/** A bound of `@MinDate` or `@MaxDate`. One given as a function changes over time, so only a Date is described. */
const dateBound =
  (relation: 'after' | 'before'): SchemaConverter =>
  metadata => {
    const bound = constraintOf(metadata, 0);
    const schema = dateTime();
    if (bound instanceof Date && !Number.isNaN(bound.getTime())) {
      schema.description = `On or ${relation} ${bound.toISOString()}.`;
    }
    return schema;
  };

/**
 * The class of the values of a property that `@Type` gives. A type function may read the plain object to choose the
 * class: it gets an empty one, and a function that throws on it describes nothing.
 */
function typeFunctionResult(typeMetadata: ClassTransformerTypeMetadata, propertyName: string): unknown {
  try {
    return typeMetadata.typeFunction({ newObject: undefined, object: {}, property: propertyName });
  } catch {
    return undefined;
  }
}

/**
 * The schema of a value that `@Type` describes. With a discriminator, the value is one of the subtypes, chosen by a
 * property of the plain object: each alternative pins that property, so that exactly one applies, and the OpenAPI
 * `discriminator` keyword maps the values to the schemas.
 */
function typeSchema(
  typeMetadata: ClassTransformerTypeMetadata,
  propertyName: string,
  context: SchemaConverterContext,
): JsonSchema {
  const discriminator = typeMetadata.options?.discriminator;
  if (discriminator && discriminator.subTypes.length > 0) {
    const property = discriminator.property;
    const alternatives = discriminator.subTypes.map(subType =>
      intersect(context.schemaOf(subType.value), {
        properties: { [property]: { const: subType.name } },
        required: [property],
      }),
    );
    const mapping = discriminator.subTypes.flatMap((subType, index) => {
      const ref = alternatives[index]?.$ref;
      return typeof ref === 'string' ? [[String(subType.name), ref] as const] : [];
    });
    const keyword: Record<string, unknown> = { propertyName: property };
    if (mapping.length > 0) keyword.mapping = Object.fromEntries(mapping);
    return { oneOf: alternatives, discriminator: keyword };
  }
  return context.schemaOf(typeFunctionResult(typeMetadata, propertyName));
}

/**
 * `@ValidateNested()`: one object, of the class that `@Type` gives, else the declared type. The declared type of a
 * collection says nothing about its items, and an object whose class is not known is still an object.
 */
const nestedValidation: SchemaConverter = (metadata, options, context) => {
  const { propertyName } = metadata;
  const typeMetadata = getTypeMetadata(options, context.target, propertyName);
  let schema: JsonSchema = {};
  if (typeMetadata) {
    schema = typeSchema(typeMetadata, propertyName, context);
  } else if (propertyKind(options, context.target, propertyName) === 'value') {
    schema = context.schemaOf(getDeclaredType(options, context.target, propertyName));
  }
  return Object.keys(schema).length > 0 ? schema : { type: 'object' };
};

/**
 * A rule without a converter of its own, such as a constraint class: the declared type of the property, when
 * `emitDecoratorMetadata` and a Reflect.getMetadata polyfill provide it. The declared type of a collection says
 * nothing about one item, which a rule with `each` describes. Neither does Object, which TypeScript declares for
 * unions, interfaces, `unknown` and `any` as well as for objects.
 */
const customValidation: SchemaConverter = (metadata, _options, context) => {
  const declared = metadata.each ? undefined : getDesignType(context.target, metadata.propertyName);
  return declared === Object ? {} : context.schemaOf(declared);
};

const empty = (): JsonSchema => ({});

const converters: SchemaConverters = {
  // Validation types: the rules that carry no name of their own.
  [ValidationTypes.CUSTOM_VALIDATION]: customValidation,
  [ValidationTypes.NESTED_VALIDATION]: nestedValidation,
  [ValidationTypes.PROMISE_VALIDATION]: empty,
  [ValidationTypes.CONDITIONAL_VALIDATION]: empty,
  [ValidationTypes.WHITELIST]: empty,
  [ValidationTypes.IS_DEFINED]: () => ({ not: { type: 'null' } }),
  // The rules of @ValidateObject() compare properties, which JSON Schema cannot express: the storage never lists them
  // with the rules of properties, and `@JSONSchema()` on the class can describe them.
  [ValidationTypes.OBJECT_VALIDATION]: empty,

  // Common
  // A condition is a function, which no schema can state: the property is left out of the required ones.
  allowIf: empty,
  isOptional: empty,
  isNullable: empty,
  isUndefinable: empty,
  equals: metadata => {
    const value = constraintOf(metadata, 0);
    return isJsonPrimitive(value) ? { type: typeOf(value), const: value } : {};
  },
  // Nothing in JSON Schema says that two properties are equal: the declared type, as for a rule of its own.
  equalsProperty: customValidation,
  notEquals: metadata => {
    const value = constraintOf(metadata, 0);
    return isJsonPrimitive(value) ? { not: { const: value } } : {};
  },
  isEmpty: () => ({ type: ['string', 'null'], enum: ['', null] }),
  // Not empty means not '', null or undefined: minLength applies to strings only, so numbers and objects still pass.
  isNotEmpty: () => ({ minLength: 1, not: { type: 'null' } }),
  isIn: metadata => {
    // Objects and functions in the list are compared by identity, which no value parsed from JSON has.
    const values = jsonPrimitives(listOf(metadata, 0));
    return values.length > 0 ? { type: typeOfAll(values), enum: values } : {};
  },
  isNotIn: metadata => {
    const values = jsonPrimitives(listOf(metadata, 0));
    return values.length > 0 ? { not: { enum: values } } : {};
  },
  isLatitude: () => ({ type: ['number', 'string'], minimum: -90, maximum: 90 }),
  isLongitude: () => ({ type: ['number', 'string'], minimum: -180, maximum: 180 }),
  isLatLong: () => ({ type: 'string' }),

  // Type checkers
  isBoolean: () => ({ type: 'boolean' }),
  isDate: dateTime,
  isNumber: () => ({ type: 'number' }),
  isInt: () => ({ type: 'integer' }),
  // JSON has no bigint: this is the text that class-transformer reads as one, and writes for one.
  isBigInt: () => ({ type: 'string', pattern: '^[+-]?\\d+$' }),
  isString: () => ({ type: 'string' }),
  isArray: () => ({ type: 'array' }),
  isObject: () => ({ type: 'object' }),
  isEnum: metadata => {
    const values = jsonPrimitives(listOf(metadata, 1));
    return values.length > 0 ? { type: typeOfAll(values), enum: values } : {};
  },

  // Numbers
  isDivisibleBy: metadata => {
    const divisor = finite(constraintOf(metadata, 0));
    return divisor ? { type: 'number', multipleOf: Math.abs(divisor) } : { type: 'number' };
  },
  isPositive: () => ({ type: 'number', exclusiveMinimum: 0 }),
  isNegative: () => ({ type: 'number', exclusiveMaximum: 0 }),
  min: metadata => {
    const minimum = finite(constraintOf(metadata, 0));
    return minimum === undefined ? { type: 'number' } : { type: 'number', minimum };
  },
  max: metadata => {
    const maximum = finite(constraintOf(metadata, 0));
    return maximum === undefined ? { type: 'number' } : { type: 'number', maximum };
  },

  // Dates
  minDate: dateBound('after'),
  maxDate: dateBound('before'),

  // Strings
  ...stringConverters,

  // Objects
  isNotEmptyObject: () => ({ type: 'object', minProperties: 1 }),
  isInstance: (metadata, _options, context) => context.schemaOf(constraintOf(metadata, 0)),

  // Arrays
  arrayContains: metadata => {
    const values = jsonPrimitives(listOf(metadata, 0));
    if (values.length === 0) return { type: 'array' };
    if (values.length === 1) return { type: 'array', contains: { const: values[0] } };
    return { type: 'array', allOf: values.map(value => ({ contains: { const: value } })) };
  },
  arrayNotContains: metadata => {
    const values = jsonPrimitives(listOf(metadata, 0));
    return values.length > 0 ? { type: 'array', items: { not: { enum: values } } } : { type: 'array' };
  },
  arrayNotEmpty: () => ({ type: 'array', minItems: 1 }),
  arrayMinSize: metadata => {
    const minItems = finite(constraintOf(metadata, 0));
    return minItems === undefined ? { type: 'array' } : { type: 'array', minItems };
  },
  arrayMaxSize: metadata => {
    const maxItems = finite(constraintOf(metadata, 0));
    return maxItems === undefined ? { type: 'array' } : { type: 'array', maxItems };
  },
  arrayUnique: () => ({ type: 'array', uniqueItems: true }),
};

/**
 * The converters of the built-in decorators and of the validation types, keyed by name. They are read-only: a
 * converter given in `additionalConverters` can call one of them and change what it returns.
 */
export const defaultConverters: Readonly<SchemaConverters> = Object.freeze(converters);
