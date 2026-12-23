/*! Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { DecoratorSchema } from './json-schema.interface.js';

/** A schema that `@JSONSchema` added to a class, or to one of its properties. */
export interface SchemaEntry {
  readonly propertyName: string | undefined;
  readonly schema: DecoratorSchema;
}

/** The schemas that `@JSONSchema` gave a class itself and each of its properties. */
export interface OwnSchemas {
  readonly classSchemas: DecoratorSchema[];
  readonly propertySchemas: Map<string, DecoratorSchema[]>;
}
