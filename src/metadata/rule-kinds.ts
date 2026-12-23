import { ValidationTypes } from '../constants/validation-types.constant.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import type { ValidationMetadata } from './validation-metadata.js';

// What the kind of a rule says about it, in one place for the validation and for the schemas, which must agree.

/**
 * The kinds of rules that check a value. The others shape its validation, as `@IsOptional()`, `@ValidatePromise()` and
 * `@Allow()` do.
 */
const CHECKING_TYPES: ReadonlySet<string> = new Set([
  ValidationTypes.CUSTOM_VALIDATION,
  ValidationTypes.IS_DEFINED,
  ValidationTypes.NESTED_VALIDATION,
]);

/**
 * Whether a rule checks its value. A rule with `each` that does so needs a collection, whose items it checks.
 */
export function checksValue(rule: ValidationMetadata): boolean {
  return CHECKING_TYPES.has(rule.type);
}

/**
 * Whether a rule of nested objects, or of the items of a collection, fails when the object or the collection is missing.
 * `@ValidateNested()` without groups of its own applies whatever the groups of the validation, so that a validation of
 * one group still walks the whole tree: for the groups that it does not name, it validates a value that is there and
 * asks for none.
 */
export function requiresValue(rule: ValidationMetadata, options: Pick<ValidatorOptions, 'groups' | 'always'>): boolean {
  return rule.groups.length > 0 || (rule.always ?? options.always) === true || !options.groups?.length;
}
