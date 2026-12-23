import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import { classOf } from '../utils/index.js';
import { placeInside, quoteName } from '../utils/printable-text.util.js';
import type { MessageNames } from '../utils/validation.util.js';
import type { Run } from './validation-run.js';

/**
 * The keys that lead to a property for whoever sent the object: those that the `propertyPath` option gives, else its
 * name in the class. An object without a class, whose properties the option cannot place, keeps its names.
 */
function clientKeys(options: ValidatorOptions, object: object, property: string): readonly [string, ...string[]] {
  const { propertyPath } = options;
  const target = propertyPath === undefined ? undefined : classOf(object);
  if (propertyPath === undefined || target === undefined) return [property];
  const keys: unknown = propertyPath(property, target, object);
  return Array.isArray(keys) && keys.length > 0 ? (keys as [string, ...string[]]) : [property];
}

/** The keys that lead to the property of a run for whoever sent the object. */
export function keysOf(options: ValidatorOptions, { object, property, keys }: Run): readonly [string, ...string[]] {
  return keys ?? clientKeys(options, object, property);
}

/** The names that the messages of a value show, each a path from the object that holds the property. */
export function namesOf(options: ValidatorOptions, run: Run): MessageNames {
  const textOf = ([first, ...others]: readonly [string, ...string[]]): string =>
    others.reduce(placeInside, quoteName(first));
  const own = (named: Run): string => {
    const { kind, key, holder } = named;
    if (kind === 'property') return textOf(keysOf(options, named));
    if (kind === 'item' && holder !== undefined) return placeInside(own(holder), key);
    if (kind === 'alternative' && holder !== undefined) return own(holder);
    // An object as a whole has no name.
    return quoteName('');
  };
  return { own: () => own(run), of: property => textOf(clientKeys(options, run.object, property)) };
}
