import type { ValidationArguments } from '../interfaces/validation-arguments.interface.js';

/**
 * Whether a decorator was given an arrow function that returns a class or an enum, rather than the class or the enum
 * itself, which a cycle of imports can leave undefined while the decorator runs. An arrow function has no `prototype`
 * of its own; a class has one, and so does a class used as an enum.
 */
export function isLazy<T>(given: T | (() => T)): given is () => T {
  return typeof given === 'function' && !Object.hasOwn(given, 'prototype');
}

/**
 * What to do about a class or an enum that a cycle of imports leaves undefined, as the last sentence of an error.
 *
 * @param example - The same call with an arrow function, such as `@IsEnum(() => TheEnum)`.
 */
export function cycleHint(example: string): string {
  return ` If a cycle of imports leaves it undefined, give a function: ${example}.`;
}

/**
 * The error of a decorator that was given something else than the class or the enum that it takes.
 *
 * @param expected - What it takes, such as `an enum`.
 * @param example - The name of such a value, for the example of an arrow function.
 */
export type Refusal = (expected: string, example: string) => TypeError;

function kindOf(value: unknown): string {
  const type = typeof value;
  return value == null ? String(value) : `${type === 'object' ? 'an' : 'a'} ${type}`;
}

/** The constraints of a rule whose decorator takes a value or an arrow function that returns it. */
export interface LazyConstraints<C extends unknown[]> {
  /** What the rule holds: an array whose getters call the function when one of them is first read. */
  readonly constraints: C;
  /** The same, for a validator: when the function returns something else, the error names the property. */
  readonly read: (args?: ValidationArguments) => C;
}

/**
 * The constraints of a rule whose decorator takes a value or an arrow function that returns it: read at once from a
 * value, and from a function when one of them is first needed. The array then has getters, so that whatever reads the
 * constraints of a rule, such as its messages and the converters of the schemas, needs no case of its own. They are
 * read once, and again only after an error.
 *
 * @param decorator - The name of the decorator, such as `IsEnum`.
 * @param given - What the decorator was given.
 * @param length - How many constraints the rule has.
 * @param toConstraints - Checks the value, and gives the constraints.
 */
export function lazyConstraints<T, C extends unknown[]>(
  decorator: string,
  given: T | (() => T),
  length: C['length'],
  toConstraints: (value: T, refuse: Refusal) => C,
): LazyConstraints<C> {
  if (!isLazy(given)) {
    const values = toConstraints(given, (expected, example) => {
      const hint = cycleHint(`@${decorator}(() => ${example})`);
      return new TypeError(`@${decorator}() takes ${expected}, not ${kindOf(given)}.${hint}`);
    });
    return { constraints: values, read: () => values };
  }
  let values: C | undefined;
  const read = (args?: ValidationArguments): C => {
    if (values !== undefined) return values;
    const value = given();
    const place = args === undefined ? '' : ` on ${args.targetName}.${args.property}`;
    values = toConstraints(
      value,
      expected =>
        new TypeError(`The function of @${decorator}()${place} returned ${kindOf(value)}: it must return ${expected}.`),
    );
    return values;
  };
  const constraints: unknown[] = [];
  for (let index = 0; index < length; index++) {
    Object.defineProperty(constraints, index, {
      get: (): unknown => read()[index],
      enumerable: true,
      configurable: true,
    });
  }
  return { constraints: constraints as C, read };
}
