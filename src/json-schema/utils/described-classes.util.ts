/*! Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import { getMetadataStorage } from '../../metadata/metadata-storage.js';
import { DecoratorSchemas } from '../decorator-schemas.js';
import type { JsonSchemaOptions } from '../interfaces/json-schema.interface.js';

/**
 * Whether something says what the plain objects of a class are: its rules, of any group, its `@JSONSchema()`, or its
 * discriminator. Without any, as for the `ObjectId` of a database driver, the plain form of the instances is not known:
 * it may be a string.
 */
export function isDescribed(type: AnyClass, options: JsonSchemaOptions): boolean {
  const storage = getMetadataStorage();
  return (
    storage.getTargetValidationMetadatas(type, false, false).length > 0 ||
    storage.getTargetObjectValidationMetadatas(type, false, false).length > 0 ||
    new DecoratorSchemas().classSchemas(type).length > 0 ||
    options.classTransformerMetadataStorage?.findDiscriminator(type) !== undefined
  );
}
