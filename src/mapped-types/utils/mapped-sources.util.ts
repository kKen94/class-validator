import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import { memberOf } from './copy-metadata.util.js';
import type { MappedSource } from './initial-values.util.js';

/**
 * The keys that PickType or OmitType received, checked: an array of property names. Numbers become strings, as they
 * name properties; symbols are refused, since rules never have symbol names.
 */
export function checkKeys(helper: string, keys: unknown): string[] {
  if (!Array.isArray(keys)) throw new TypeError(`${helper} takes an array of property names.`);
  return (keys as unknown[]).map(key => {
    if (typeof key === 'string') return key;
    if (typeof key === 'number') return String(key);
    throw new TypeError(`${helper} takes property names, which are strings or numbers, not a ${typeof key}.`);
  });
}

/**
 * A class of a mapped type and the properties that the mapped type takes from it: those that the helper selects and
 * that are not getters without a setter or methods, which have no value to copy.
 */
export function mappedSource(cls: AnyClass, selected: (property: string) => boolean): MappedSource {
  return { cls, takes: property => selected(property) && memberOf(cls, property) === undefined };
}
