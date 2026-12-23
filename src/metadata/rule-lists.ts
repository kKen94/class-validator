import { ValidationTypes } from '../constants/validation-types.constant.js';
import { ALLOW_IF } from './condition-entries.js';
import { getSharedData } from './shared-data.js';
import type { ValidationMetadata } from './validation-metadata.js';

// The rules made of lists of rules, those of `@AnyOf()`, `@IsTuple()` and `@ValidateEach()`: their names, which the
// validation and the schemas look for, and what reads the decorators that they are given.

/**
 * The name of the rule of `@AnyOf()`: the key of its failures in `ValidationError.constraints`.
 */
export const ANY_OF = 'anyOf';

/**
 * The name of the rule of `@IsTuple()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_TUPLE = 'isTuple';

/**
 * The name of the rule of `@ValidateEach()`. No error has it as a key: what fails are the rules that the items are given.
 */
export const VALIDATE_EACH = 'validateEach';

/**
 * A decorator that adds rules to a property: any of this package, or a custom one, built on `ValidateBy` or on
 * `registerDecorator`. The decorators that take lists of rules call it as `experimentalDecorators` does.
 */
export type RuleDecorator = (target: object, propertyKey: string) => void;

/**
 * One decorator, or several whose rules apply together.
 */
export type RuleList = RuleDecorator | readonly RuleDecorator[];

function wrongListError(owner: string): TypeError {
  return new TypeError(`${owner} takes decorators, such as IsString(), or non-empty lists of them.`);
}

/** The rules that a decorator adds to a property. They are taken from a class made for them, which keeps none. */
function rulesOf(decorator: RuleDecorator): readonly ValidationMetadata[] {
  // eslint-disable-next-line @typescript-eslint/no-extraneous-class -- it only receives the rules.
  class Value {}
  const { validations } = getSharedData();
  try {
    decorator(Value.prototype, 'value');
    return validations.get(Value) ?? [];
  } finally {
    validations.delete(Value);
  }
}

/** Throws for the rules that mean nothing inside a list. */
function checkListed(owner: string, rules: readonly ValidationMetadata[]): void {
  for (const { type, name, groups, always } of rules) {
    if (groups.length > 0 || always !== undefined) {
      throw new TypeError(`The rules inside ${owner} take no groups and no always: give them to ${owner} itself.`);
    }
    // They are about the property: one waits for its value, the other says whether the object may have it.
    const misplaced =
      type === ValidationTypes.PROMISE_VALIDATION ? '@ValidatePromise()' : name === ALLOW_IF ? '@AllowIf()' : undefined;
    if (misplaced !== undefined) throw new TypeError(`${misplaced} goes next to ${owner}, not inside it.`);
  }
  if (rules.every(rule => rule.type === ValidationTypes.CONDITIONAL_VALIDATION)) {
    throw new TypeError(
      `${owner} got a list with nothing but conditions, which any value passes: add a rule, or say so with Allow().`,
    );
  }
}

/**
 * The rules of the decorators of a list, in the order of the list. They are read once, when the class is defined, and
 * a mistake throws a `TypeError` there.
 *
 * @param owner - The decorator that was given the list, for the errors, such as `@AnyOf()`.
 */
export function rulesOfList(owner: string, list: RuleList): readonly ValidationMetadata[] {
  const decorators: unknown = typeof list === 'function' ? [list] : list;
  if (!Array.isArray(decorators) || decorators.length === 0) throw wrongListError(owner);
  const rules = decorators.flatMap((decorator: unknown) => {
    if (typeof decorator !== 'function') throw wrongListError(owner);
    const added = rulesOf(decorator as RuleDecorator);
    if (added.length > 0) return added;
    throw new TypeError(`${owner} got a decorator that adds no rule: call it, as in IsString().`);
  });
  checkListed(owner, rules);
  return rules;
}

/**
 * The rules of several lists, such as the alternatives of `@AnyOf()`, each read as `rulesOfList` reads one.
 */
export function rulesOfLists(owner: string, lists: readonly RuleList[]): readonly (readonly ValidationMetadata[])[] {
  if (!Array.isArray(lists) || lists.length === 0) throw wrongListError(owner);
  return (lists as readonly RuleList[]).map(list => rulesOfList(owner, list));
}

/**
 * The rules that a rule of `@ValidateEach()` gives to the items; undefined for any other rule.
 */
export function itemRulesOf(rule: ValidationMetadata): readonly ValidationMetadata[] | undefined {
  return rule.name === VALIDATE_EACH ? rule.rules?.flat() : undefined;
}
