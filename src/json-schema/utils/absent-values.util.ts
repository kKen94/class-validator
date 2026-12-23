/*! Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { checksValue, requiresValue } from '../../metadata/rule-kinds.js';
import type { ValidationMetadata } from '../../metadata/validation-metadata.js';
import type { JsonSchemaOptions } from '../interfaces/json-schema.interface.js';
import { listOf } from './rule-constraints.util.js';

// What the rules say of a value that is not there: a property that the object lacks, whose value is undefined, or null.

function isCondition(rule: ValidationMetadata): boolean {
  return !rule.each && rule.type === ValidationTypes.CONDITIONAL_VALIDATION;
}

function isDefinedRule(rule: ValidationMetadata): boolean {
  return !rule.each && rule.type === ValidationTypes.IS_DEFINED;
}

/** Whether undefined or null fails a rule. */
function failsOn(absent: undefined | null, rule: ValidationMetadata, options: JsonSchemaOptions): boolean {
  if (rule.validateIf) return false;
  if (rule.type === ValidationTypes.NESTED_VALIDATION || (rule.each && checksValue(rule))) {
    // A nested object must be there, and so must a collection whose items have rules. Null is there, and is neither.
    return absent === null || requiresValue(rule, options);
  }
  if (rule.each || !checksValue(rule)) return false;
  switch (rule.name) {
    case 'anyOf':
      return rule.rules?.every(list => refuses(absent, list, options)) ?? true;
    case 'isEmpty':
      return false;
    case 'equalsProperty':
      // The other property may be missing, or null, too.
      return false;
    case 'equals':
      return rule.constraints[0] !== absent;
    case 'notEquals':
      return rule.constraints[0] === absent;
    case 'isIn':
      return !listOf(rule, 0).includes(absent);
    case 'isNotIn':
      return listOf(rule, 0).includes(absent);
    default:
      return true;
  }
}

/**
 * Whether the rules of a value refuse it when it is undefined, or null. `@IsNullable()` skips them for null alone and
 * `@IsUndefinable()` for undefined alone, while `@IsOptional()`, `@ValidateIf()`, `@AllowIf()` and a `validateIf` option
 * may skip them for both. `@ValidatePromise()` and `@Allow()` refuse nothing, and a condition with `each` is about the
 * items.
 */
export function refuses(
  absent: undefined | null,
  rules: readonly ValidationMetadata[],
  options: JsonSchemaOptions,
): boolean {
  const other = absent === null ? 'isUndefinable' : 'isNullable';
  if (rules.some(rule => isCondition(rule) && rule.name !== other)) return false;
  return rules.some(rule => failsOn(absent, rule, options));
}

/**
 * Whether a property fails its rules when it is undefined, as in an object that lacks it, or null. With
 * `skipMissingProperties`, only `@IsDefined()` runs on such a value.
 */
export function propertyRefuses(
  absent: undefined | null,
  rules: readonly ValidationMetadata[],
  options: JsonSchemaOptions,
): boolean {
  const running = options.skipMissingProperties
    ? rules.filter(rule => isCondition(rule) || isDefinedRule(rule))
    : rules;
  return refuses(absent, running, options);
}

/** Whether a condition lets a value be null: `@IsOptional()` and `@IsNullable()` skip every rule then. */
export function acceptsNull(rules: readonly ValidationMetadata[]): boolean {
  return rules.some(rule => isCondition(rule) && (rule.name === 'isOptional' || rule.name === 'isNullable'));
}

/** Whether `skipMissingProperties` skips the rules of a property that is null: it does without an `@IsDefined()`. */
export function skipsNull(rules: readonly ValidationMetadata[], options: JsonSchemaOptions): boolean {
  return options.skipMissingProperties === true && !rules.some(isDefinedRule);
}
