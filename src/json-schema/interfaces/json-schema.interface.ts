/* Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import type { ValidationMetadata } from '../../metadata/validation-metadata.js';

/**
 * The type names of JSON Schema.
 */
export type JsonSchemaTypeName = 'array' | 'boolean' | 'integer' | 'null' | 'number' | 'object' | 'string';

/**
 * A schema of JSON Schema 2020-12, the dialect of OpenAPI 3.1. The keywords that this library writes are typed; other
 * keywords, such as the `discriminator` of OpenAPI or an `x-` extension, are allowed too.
 */
export interface JsonSchema {
  /** The URI of the dialect of the schema. */
  $schema?: string;
  /** The URI that identifies the schema. */
  $id?: string;
  /** A reference to another schema, such as `#/$defs/User`. */
  $ref?: string;
  /** Schemas that the others reference, keyed by name. */
  $defs?: Record<string, JsonSchema>;
  /** A comment for the readers of the schema, which validation ignores. */
  $comment?: string;

  /** A short title of the value. */
  title?: string;
  /** A description of the value. */
  description?: string;
  /** The value that applies when the value is missing. */
  default?: unknown;
  /** Examples of valid values. */
  examples?: unknown[];
  /** Whether the value should no longer be used. */
  deprecated?: boolean;
  /** Whether the value is managed by its owner, such as an id that a server sets. */
  readOnly?: boolean;
  /** Whether the value is never returned, such as a password. */
  writeOnly?: boolean;

  /** The JSON type of the value, or the types it can have. */
  type?: JsonSchemaTypeName | JsonSchemaTypeName[];
  /** The values that the value can be. */
  enum?: unknown[];
  /** The only value that the value can be. */
  const?: unknown;

  /** A number that the value is a multiple of. */
  multipleOf?: number;
  /** The lowest number that the value can be. */
  minimum?: number;
  /** A number that the value is greater than. */
  exclusiveMinimum?: number;
  /** The highest number that the value can be. */
  maximum?: number;
  /** A number that the value is less than. */
  exclusiveMaximum?: number;

  /** The fewest characters that the string can have. */
  minLength?: number;
  /** The most characters that the string can have. */
  maxLength?: number;
  /** A regular expression, of the ECMA-262 dialect, that the string matches. */
  pattern?: string;
  /** The format of the string, such as `email` or `date-time`. */
  format?: string;
  /** The encoding of the content of the string, such as `base64`. */
  contentEncoding?: string;
  /** The media type of the content of the string, such as `application/json`. */
  contentMediaType?: string;

  /** The schema of the items of the array that `prefixItems` does not describe. */
  items?: JsonSchema | boolean;
  /** The schemas of the first items of the array, one each. */
  prefixItems?: (JsonSchema | boolean)[];
  /** A schema that at least one item of the array matches. */
  contains?: JsonSchema | boolean;
  /** The fewest items that the array can have. */
  minItems?: number;
  /** The most items that the array can have. */
  maxItems?: number;
  /** Whether the items of the array are all different. */
  uniqueItems?: boolean;

  /** The schemas of the properties of the object, keyed by name. */
  properties?: Record<string, JsonSchema | boolean>;
  /** The schema of the properties of the object that `properties` and `patternProperties` do not describe. */
  additionalProperties?: JsonSchema | boolean;
  /** The schemas of the properties of the object whose names match a regular expression, keyed by it. */
  patternProperties?: Record<string, JsonSchema | boolean>;
  /** The schema that the names of the properties of the object match. */
  propertyNames?: JsonSchema | boolean;
  /** The properties that the object must have. */
  required?: string[];
  /** The fewest properties that the object can have. */
  minProperties?: number;
  /** The most properties that the object can have. */
  maxProperties?: number;

  /** Schemas that the value matches all of. */
  allOf?: (JsonSchema | boolean)[];
  /** Schemas that the value matches at least one of. */
  anyOf?: (JsonSchema | boolean)[];
  /** Schemas that the value matches exactly one of. */
  oneOf?: (JsonSchema | boolean)[];
  /** A schema that the value does not match. */
  not?: JsonSchema | boolean;
  /** A condition: the value matches `then` when it matches this schema, and `else` when it does not. */
  if?: JsonSchema | boolean;
  /** The schema that the value matches when it matches `if`. */
  then?: JsonSchema | boolean;
  /** The schema that the value matches when it does not match `if`. */
  else?: JsonSchema | boolean;

  /** Any other keyword, such as the `discriminator` of OpenAPI or an `x-` extension. */
  [keyword: string]: unknown;
}

/**
 * What a converter can ask of the schema generation.
 */
export interface SchemaConverterContext {
  /**
   * The class whose schema is being made. For an inherited rule it is a subclass of `metadata.target`: read what
   * subclasses may redeclare, such as the type of a property, from here.
   */
  readonly target: AnyClass;

  /**
   * The schema of the values of a type. A class of the application gives a `$ref` to its schema, which the result
   * then includes; String, Number, Boolean, Date, the arrays and the collections give their JSON shape; anything else
   * gives an empty schema.
   */
  schemaOf(type: unknown): JsonSchema;
}

/**
 * Converts a validation rule to the schema of the values it accepts. A rule with `each` describes one item of the
 * collection: the generation puts the schema under `items`, or under `additionalProperties` for a Map. Undefined adds
 * nothing to the property.
 */
export type SchemaConverter = (
  metadata: ValidationMetadata,
  options: JsonSchemaOptions,
  context: SchemaConverterContext,
) => JsonSchema | undefined;

/**
 * Converters keyed by the name of a rule: the name of a built-in decorator, such as `isString`, the name given to
 * `ValidateBy` or `registerDecorator`, the name of a constraint class in `@ValidatorConstraint`, which is its class
 * name by default, or a validation type. A schema object is used as it is.
 */
export type SchemaConverters = Record<string, SchemaConverter | JsonSchema>;

/**
 * What `@JSONSchema` adds: an object, merged into the schema that the validation rules give, or a function that gets
 * that schema and the options and returns the schema to use.
 */
export type DecoratorSchema = JsonSchema | ((schema: JsonSchema, options: JsonSchemaOptions) => JsonSchema);

/**
 * Options of a class-transformer transformation that apply to one direction only.
 */
export interface ClassTransformerDirectionOptions {
  /** Whether the decorator applies only when a plain object is transformed into a class instance. */
  toClassOnly?: boolean;

  /** Whether the decorator applies only when a class instance is transformed into a plain object. */
  toPlainOnly?: boolean;
}

/**
 * The `@Type` metadata of a property, as class-transformer keeps it.
 */
export interface ClassTransformerTypeMetadata {
  /** The type the property was declared with, or the collection given in the options. */
  reflectedType?: unknown;

  /** Returns the class of the values. */
  typeFunction(options: { newObject: unknown; object: Record<string, unknown>; property: string }): unknown;

  /** The options given to `@Type`. */
  options?: {
    /** The collection, such as Map or Set, that holds the values; Object for a record, a plain object of values. */
    collection?: unknown;
    /** Chooses the class of each value by a property of the plain object. */
    discriminator?: {
      /** The property of the plain object that names the class of the value. */
      property: string;
      /** The classes that the values can have, each with the name that the property gives it. */
      subTypes: readonly {
        /** The value of the property for this class. */
        name: string | number;
        /** The class. */
        value: unknown;
      }[];
    };
  };
}

/**
 * The part of class-transformer's metadata storage that the schemas read: `@Type` for nested classes and collections,
 * `@Exclude` and `@Expose` for the properties and their names. Pass `defaultMetadataStorage` of
 * @kken94/class-transformer.
 */
export interface ClassTransformerMetadataStorage {
  /** The `@Type` of a property, from the class or else from its nearest ancestor that has one. */
  findTypeMetadata(target: AnyClass, propertyName: string): ClassTransformerTypeMetadata | undefined;

  /** The `@Exclude` of a property, from the class or else from its nearest ancestor that has one. */
  findExcludeMetadata(
    target: AnyClass,
    propertyName: string,
  ):
    | {
        /** The options given to `@Exclude`. */
        options?: ClassTransformerDirectionOptions;
      }
    | undefined;

  /** The `@Expose` of a property, from the class or else from its nearest ancestor that has one. */
  findExposeMetadata(
    target: AnyClass,
    propertyName: string,
  ):
    | {
        /** The options given to `@Expose`. */
        options?: ClassTransformerDirectionOptions & {
          /** The name of the property in plain objects. */
          name?: string;
          /** The keys of the place of the property in plain objects, when it sits in nested objects. */
          path?: readonly string[];
        };
      }
    | undefined;

  /**
   * 'excludeAll' when only the properties with `@Expose` are transformed: the class has `@Exclude()` alone on it, or
   * has neither `@Expose()` nor `@Exclude()` on it and its nearest ancestor with either has `@Exclude()` alone.
   */
  getStrategy(target: AnyClass): string;
}

/**
 * Options of the schema generation.
 */
export interface JsonSchemaOptions {
  /**
   * The classes that `validationMetadatasToSchemas` describes, with every class they reach through nested rules.
   * Without it, the result describes the classes that the metadata storage knows: with experimentalDecorators every
   * decorated class, with standard decorators only those validated or described so far. Pass it with standard
   * decorators.
   */
  classes?: readonly AnyClass[];

  /**
   * Converters merged over `defaultConverters`, keyed by the name of a rule.
   */
  additionalConverters?: SchemaConverters;

  /**
   * The metadata storage of class-transformer. With it, `@Type` gives the class of nested values and their collection,
   * `@Exclude` leaves properties out, `@Expose({ name })` renames them and `@Expose({ path })` nests them.
   */
  classTransformerMetadataStorage?: ClassTransformerMetadataStorage;

  /**
   * Names the properties as class-transformer's option of the same name writes them in plain objects, such as its
   * `snakeCaseNaming`: in `properties` and in `required`. The name of `@Expose({ name })` wins over it, and it leaves
   * the keys of `@Expose({ path })` as they are written. Two properties that it gives one name throw a TypeError, as
   * class-transformer does.
   */
  namingPolicy?: {
    /** The name that a property takes in plain objects. */
    toPlain(propertyName: string): string;
  };

  /**
   * Which plain object the schema describes: the one transformed into a class instance, such as a request body
   * ('input', the default), or the one an instance is transformed into, such as a response ('output'). It decides
   * which `@Exclude` and `@Expose` with `toClassOnly` or `toPlainOnly` apply.
   */
  direction?: 'input' | 'output';

  /**
   * The validation groups to describe, as in the options of `validate`.
   */
  groups?: string[];

  /**
   * Whether rules without groups apply when groups are given, as in the options of `validate`.
   */
  always?: boolean;

  /**
   * Whether rules with groups are left out when no groups are given, as in the options of `validate`.
   */
  strictGroups?: boolean;

  /**
   * Whether nested classes are written into the schema that uses them instead of referenced with `$ref`. A class
   * that contains itself, directly or through others, is still referenced.
   */
  inline?: boolean;

  /**
   * The `$ref` of a schema: a prefix of its name, '#/$defs/' by default, or a function of its name. For OpenAPI use
   * '#/components/schemas/'.
   */
  refPointerPrefix?: string | ((name: string) => string);

  /**
   * The static property of a class that holds the name of its schema; the class name when the class has none.
   */
  schemaNameField?: string;

  /**
   * Describes the validation with `skipMissingProperties`: only `@IsDefined` makes a property required, and the
   * others accept null.
   */
  skipMissingProperties?: boolean;
}
