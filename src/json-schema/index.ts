/* Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

export { defaultConverters } from './converters.js';
export { JSONSchema, type SchemaDecorator } from './decorator.js';
export { targetConstructorToSchema, validationMetadatasToSchemas } from './generator.js';
export type {
  ClassTransformerDirectionOptions,
  ClassTransformerMetadataStorage,
  ClassTransformerTypeMetadata,
  DecoratorSchema,
  JsonSchema,
  JsonSchemaOptions,
  JsonSchemaTypeName,
  SchemaConverter,
  SchemaConverterContext,
  SchemaConverters,
} from './types.js';
