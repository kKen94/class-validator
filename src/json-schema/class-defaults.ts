/*! Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import { ValidationTypes } from '../constants/validation-types.constant.js';
import type { AnyClass } from '../interfaces/class-constructor.type.js';
import { checksValue } from '../metadata/rule-kinds.js';
import { ANY_OF } from '../metadata/rule-lists.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import type { JsonSchemaOptions } from './interfaces/json-schema.interface.js';
import { refuses } from './utils/absent-values.util.js';

/** A value of a new instance that a schema can state as a default: the array has no items. */
export type DefaultValue = string | number | boolean | readonly never[];

/** The value that a new instance has for a property. */
export interface InitialValue {
  readonly value: DefaultValue;
  /** Whether it passes the rules of the property. A placeholder, such as an empty string for an email, does not. */
  readonly isValid: boolean;
}

/** The conditions that no function of the application decides. They hold for any value that can be a default. */
const OWN_CONDITIONS: ReadonlySet<string | undefined> = new Set(['isOptional', 'isNullable', 'isUndefinable']);

function isDefaultValue(value: unknown): value is DefaultValue {
  if (Array.isArray(value)) return value.length === 0;
  return typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value);
}

/**
 * Whether the answer of a rule about a value is known here, without a call to the application: the rule is one of this
 * package, without a condition of the application, and does not read the other properties, which the client may send.
 */
function isAnswerable(rule: ValidationMetadata): boolean {
  if (rule.validateIf !== undefined) return false;
  if (rule.type === ValidationTypes.CONDITIONAL_VALIDATION) return OWN_CONDITIONS.has(rule.name);
  if (!checksValue(rule) || rule.type === ValidationTypes.NESTED_VALIDATION) return true;
  if (rule.rules !== undefined) return rule.rules.flat().every(isAnswerable);
  return rule.builtIn === true && rule.name !== 'equalsProperty';
}

/** Whether a value passes a rule whose answer is known here, as in the validation, which would also write messages. */
function passes(value: DefaultValue, rule: ValidationMetadata, options: JsonSchemaOptions): boolean {
  if (!checksValue(rule)) return true;
  // An array without items has none that could fail.
  if (rule.each) return rule.each === true && Array.isArray(value);
  const { rules: lists, validator, constraints, target, propertyName: property } = rule;
  if (lists === undefined) {
    const args = { targetName: target.name, property, key: undefined, object: {}, value, constraints, root: {} };
    // A rule of @ValidateNested() has no validator: it takes an object, which none of these values is.
    return validator?.validate(value, { ...args, context: undefined }) === true;
  }
  if (rule.name === ANY_OF) return lists.some(list => list.every(listed => passes(value, listed, options)));
  // A tuple, whose positions are all missing.
  return Array.isArray(value) && !lists.some(list => refuses(undefined, list, options));
}

/**
 * The defaults of the classes: the values that a new instance has for its properties, which class-transformer keeps for
 * the keys that a plain object lacks. One instance serves one generation, which makes each class once at most.
 */
export class ClassDefaults {
  readonly #instances = new Map<AnyClass, object>();

  /**
   * The value that a new instance of the class holds for a property, and whether it passes the rules of the property;
   * undefined for a value that no schema states, or whose rules only the application can answer.
   */
  find(
    target: AnyClass,
    property: string,
    rules: readonly ValidationMetadata[],
    options: JsonSchemaOptions,
  ): InitialValue | undefined {
    if (!rules.every(isAnswerable)) return undefined;
    // The value of a getter would come from the application.
    const value: unknown = Object.getOwnPropertyDescriptor(this.#instanceOf(target), property)?.value;
    if (!isDefaultValue(value)) return undefined;
    try {
      return { value, isValid: rules.every(rule => passes(value, rule, options)) };
    } catch {
      // The converter of a rule that cannot run, such as an @IsEnum() whose function returns no enum, says so.
      return undefined;
    }
  }

  /** The instance of a class, without properties when its constructor throws. */
  #instanceOf(target: AnyClass): object {
    let instance = this.#instances.get(target);
    if (instance === undefined) {
      try {
        instance = Reflect.construct(target, []) as object;
      } catch {
        // A constructor may need arguments, which class-transformer gives none of either.
        instance = {};
      }
      this.#instances.set(target, instance);
    }
    return instance;
  }
}
