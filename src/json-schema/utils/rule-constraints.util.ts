/*! Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { ValidationMetadata } from '../../metadata/validation-metadata.js';

/** One of the constraints of a rule. */
export function constraintOf(metadata: ValidationMetadata, index: number): unknown {
  return metadata.constraints[index];
}

/** The list that a rule was given as one of its constraints; empty when it was given none. */
export function listOf(metadata: ValidationMetadata, index: number): readonly unknown[] {
  const list = constraintOf(metadata, index);
  return Array.isArray(list) ? list : [];
}

/** The options of a rule: the constraint at an index, the first one by default; empty when it was given none. */
export function optionsOf(metadata: ValidationMetadata, index = 0): Record<string, unknown> {
  const options = constraintOf(metadata, index);
  return typeof options === 'object' && options !== null ? (options as Record<string, unknown>) : {};
}

/** A number that a schema can state; undefined for any other value. */
export function finite(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}
