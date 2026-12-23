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
 * @param decorator - The name of the decorator, such as `IsEnum`.
 * @param expected - What it takes, such as `an enum`.
 * @param example - The name of such a value, for the example of an arrow function.
 * @param given - What it was given.
 */
export function wrongValueError(decorator: string, expected: string, example: string, given: unknown): TypeError {
  const type = typeof given;
  const kind = given == null ? String(given) : `${type === 'object' ? 'an' : 'a'} ${type}`;
  return new TypeError(
    `@${decorator}() takes ${expected}, not ${kind}.${cycleHint(`@${decorator}(() => ${example})`)}`,
  );
}

/**
 * The constraints of a rule whose decorator takes a value or an arrow function that returns it: read at once from a
 * value, and from a function when one of them is first needed. The array then has getters, so that whatever reads the
 * constraints of a rule, such as its messages and the converters of the schemas, needs no case of its own. They are
 * read once, and again only after an error.
 *
 * @param given - What the decorator was given.
 * @param length - How many constraints the rule has.
 * @param read - Checks the value, and gives the constraints.
 */
export function lazyConstraints<T, C extends unknown[]>(
  given: T | (() => T),
  length: C['length'],
  read: (value: T) => C,
): C {
  if (!isLazy(given)) return read(given);
  let values: C | undefined;
  const constraints: unknown[] = [];
  for (let index = 0; index < length; index++) {
    Object.defineProperty(constraints, index, {
      get: (): unknown => (values ??= read(given()))[index],
      enumerable: true,
      configurable: true,
    });
  }
  return constraints as C;
}
