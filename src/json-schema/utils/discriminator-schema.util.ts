/*! Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import type { ClassTransformerDiscriminator } from '../interfaces/class-transformer.interface.js';
import type { JsonSchema } from '../interfaces/json-schema.interface.js';
import { intersect } from './merge.util.js';

/**
 * The schema of a value that is of one of the classes of a discriminator. Each class is an alternative that asks for its
 * name, so that exactly one applies, and the `discriminator` keyword of OpenAPI maps the names to the schemas. The
 * fallback is an alternative that takes the other names, and none at all.
 *
 * @param schemaOf - The schema of one of the classes: a reference to it, or the schema itself.
 */
export function discriminatorSchema(
  { property, subTypes, fallback }: ClassTransformerDiscriminator,
  schemaOf: (type: AnyClass) => JsonSchema,
): JsonSchema {
  if (fallback !== undefined && subTypes.length === 0) return schemaOf(fallback);
  const alternatives = subTypes.map(({ name, value }) =>
    intersect(schemaOf(value), { properties: { [property]: { const: name } }, required: [property] }),
  );
  if (fallback !== undefined) {
    const names = subTypes.map(({ name }) => name);
    const isNamed: JsonSchema = { properties: { [property]: { enum: names } }, required: [property] };
    // A tool that follows the keyword refuses a name without a mapping, and here every name is accepted.
    return { oneOf: [...alternatives, intersect(schemaOf(fallback), { not: isNamed })] };
  }
  const mapping = subTypes.flatMap(({ name }, index) => {
    const ref = alternatives[index]?.$ref;
    return typeof ref === 'string' ? [[String(name), ref] as const] : [];
  });
  if (mapping.length === 0) return { oneOf: alternatives, discriminator: { propertyName: property } };
  // The same holds for the name of a class whose schema is written in place, next to references to the others.
  if (mapping.length < subTypes.length) return { oneOf: alternatives };
  return { oneOf: alternatives, discriminator: { propertyName: property, mapping: Object.fromEntries(mapping) } };
}

/**
 * What a discriminator says of the objects of a class when it names no other: they hold its name, or one of its names.
 *
 * @param isRequired - Whether they must have it: class-transformer always writes the name, and does not ask for it where
 * there is no other class.
 */
export function ownNameSchema({ property, subTypes }: ClassTransformerDiscriminator, isRequired: boolean): JsonSchema {
  const [name, ...others] = subTypes.map(subType => subType.name);
  const names: JsonSchema = others.length === 0 ? { const: name } : { enum: [name, ...others] };
  const schema: JsonSchema = { properties: { [property]: names } };
  return isRequired ? { ...schema, required: [property] } : schema;
}
