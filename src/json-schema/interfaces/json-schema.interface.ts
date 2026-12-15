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
  $schema?: string;
  $id?: string;
  $ref?: string;
  $defs?: Record<string, JsonSchema>;
  $comment?: string;

  title?: string;
  description?: string;
  default?: unknown;
  examples?: unknown[];
  deprecated?: boolean;
  readOnly?: boolean;
  writeOnly?: boolean;

  type?: JsonSchemaTypeName | JsonSchemaTypeName[];
  enum?: unknown[];
  const?: unknown;

  multipleOf?: number;
  minimum?: number;
  exclusiveMinimum?: number;
  maximum?: number;
  exclusiveMaximum?: number;

  minLength?: number;
  maxLength?: number;
  pattern?: string;
  format?: string;
  contentEncoding?: string;
  contentMediaType?: string;

  items?: JsonSchema | boolean;
  prefixItems?: (JsonSchema | boolean)[];
  contains?: JsonSchema | boolean;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;

  properties?: Record<string, JsonSchema | boolean>;
  additionalProperties?: JsonSchema | boolean;
  patternProperties?: Record<string, JsonSchema | boolean>;
  propertyNames?: JsonSchema | boolean;
  required?: string[];
  minProperties?: number;
  maxProperties?: number;

  allOf?: (JsonSchema | boolean)[];
  anyOf?: (JsonSchema | boolean)[];
  oneOf?: (JsonSchema | boolean)[];
  not?: JsonSchema | boolean;
  if?: JsonSchema | boolean;
  then?: JsonSchema | boolean;
  else?: JsonSchema | boolean;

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
  context: SchemaConverterContext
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
  toClassOnly?: boolean;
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

  options?: {
    /** The collection, such as Map or Set, that holds the values. */
    collection?: unknown;
    /** Chooses the class of each value by a property of the plain object. */
    discriminator?: { property: string; subTypes: readonly { name: string | number; value: unknown }[] };
  };
}

/**
 * The part of class-transformer's metadata storage that the schemas read: `@Type` for nested classes and collections,
 * `@Exclude` and `@Expose` for the properties and their names. Pass `defaultMetadataStorage` of
 * @kken94/class-transformer.
 */
export interface ClassTransformerMetadataStorage {
  findTypeMetadata(target: AnyClass, propertyName: string): ClassTransformerTypeMetadata | undefined;
  findExcludeMetadata(
    target: AnyClass,
    propertyName: string
  ): { options?: ClassTransformerDirectionOptions } | undefined;
  findExposeMetadata(
    target: AnyClass,
    propertyName: string
  ): { options?: ClassTransformerDirectionOptions & { name?: string } } | undefined;
  /** 'excludeAll' when the class itself has `@Exclude()`: only the properties with `@Expose` are transformed. */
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
   * `@Exclude` leaves properties out and `@Expose({ name })` renames them.
   */
  classTransformerMetadataStorage?: ClassTransformerMetadataStorage;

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
