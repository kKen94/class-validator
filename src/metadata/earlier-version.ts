import type { AnyClass } from '../interfaces/class-constructor.type.js';
import { getOwnMetadataValue } from './standard-metadata.js';

// The keys of the rules of class-validator 1.x, whose shape this version cannot read: on the global object, those of the
// classes decorated with experimentalDecorators, and in the decorator metadata of a class, those of standard decorators.
const EARLIER_SHARED_DATA = Symbol.for('@kken94/class-validator.metadata-storage.v1');
const EARLIER_ENTRIES = Symbol.for('@kken94/class-validator.decorator-entries.v1');

/** Whether class-validator 1.x gave a class rules. The data of that version is only read, and never created. */
function hasEarlierRules(cls: AnyClass): boolean {
  if (getOwnMetadataValue(cls, EARLIER_ENTRIES) !== undefined) return true;
  const data: unknown = Reflect.get(globalThis, EARLIER_SHARED_DATA);
  const validations: unknown = typeof data === 'object' && data !== null ? Reflect.get(data, 'validations') : undefined;
  return validations instanceof Map && validations.has(cls);
}

/**
 * Refuses a class that class-validator 1.x decorated. For this version it would have no rules, and a validation that
 * accepts unknown values, as the pipe of NestJS runs, would let anything pass.
 */
export function refuseEarlierRules(cls: AnyClass): void {
  if (!hasEarlierRules(cls)) return;
  throw new TypeError(
    `${cls.name || 'An anonymous class'} is decorated with class-validator 1.x, which this version cannot read: ` +
      'use one version of @kken94/class-validator.',
  );
}
