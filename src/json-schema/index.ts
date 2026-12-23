/*! Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

export { defaultConverters } from './constants/default-converters.constant.js';
export { JSONSchema, type SchemaDecorator } from './decorators/json-schema.decorator.js';
export { targetConstructorToSchema, validationMetadatasToSchemas } from './generator.js';
export type {
  ClassTransformerDiscriminator,
  ClassTransformerMetadataStorage,
  ClassTransformerOptions,
} from './interfaces/class-transformer.interface.js';
export type {
  DecoratorSchema,
  JsonSchema,
  JsonSchemaOptions,
  JsonSchemaTypeName,
  SchemaConverter,
  SchemaConverterContext,
  SchemaConverters,
} from './interfaces/json-schema.interface.js';
