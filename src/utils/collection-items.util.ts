/**
 * Tells whether a value is a record: a plain object, such as one that `JSON.parse` made, whose prototype is null or
 * `Object.prototype`. Each realm has an `Object.prototype` of its own, and under Jest the functions of Node.js, such as
 * `structuredClone`, give objects of another realm: it is the prototype that owns `isPrototypeOf`.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const prototype = Object.getPrototypeOf(value) as object | null;
  return prototype === null || prototype === Object.prototype || Object.hasOwn(prototype, 'isPrototypeOf');
}

/**
 * Tells whether an object is a Set, or a Map, of this realm or of another, whose objects are no instances of the classes
 * of this one.
 */
function isInstanceOfAnyRealm(value: object, cls: SetConstructor | MapConstructor): boolean {
  if (!(value instanceof cls) && Reflect.get(value, Symbol.toStringTag) !== cls.name) return false;
  try {
    // The getter reads the size of the collections of every realm, and throws for an object that only takes their name
    // or their prototype.
    Reflect.get(cls.prototype, 'size', value);
    return true;
  } catch {
    return false;
  }
}

function isSet(value: object): value is ReadonlySet<unknown> {
  return isInstanceOfAnyRealm(value, Set);
}

function isMap(value: object): value is ReadonlyMap<unknown, unknown> {
  return isInstanceOfAnyRealm(value, Map);
}

/** A value whose items a rule with `each: true` checks. */
export type Collection = readonly unknown[] | ReadonlySet<unknown> | ReadonlyMap<unknown, unknown>;

/**
 * Tells whether a value is an array, a Set or a Map.
 */
export function isCollection(value: unknown): value is Collection {
  return Array.isArray(value) || (typeof value === 'object' && value !== null && (isSet(value) || isMap(value)));
}

/**
 * Tells whether a value is an array with no more items than a tuple of the length given: it may have fewer.
 */
export function isTupleOf(value: unknown, length: number): value is readonly unknown[] {
  return Array.isArray(value) && value.length <= length;
}

/** A value that holds items: a collection, or a record, whose items a rule with `each: 'record'` checks. */
type ItemHolder = Collection | Readonly<Record<string, unknown>>;

/**
 * Tells whether a value holds the items that rules with `each` check: whether it is a record, for `each: 'record'`, or a
 * collection.
 */
export function hasItems(value: unknown, inRecord: boolean): value is ItemHolder {
  return inRecord ? isRecord(value) : isCollection(value);
}

/**
 * Visits the items of a collection or of a record, in their order, until the visitor returns false. The items of an
 * array and of a Set come with their position, those of a Map and of a record with their key. A hole of an array is an
 * item that is undefined.
 */
export function visitItems(value: ItemHolder, visit: (key: unknown, item: unknown) => boolean): void {
  if (Array.isArray(value)) {
    const items: readonly unknown[] = value;
    for (let index = 0; index < items.length; index++) if (!visit(index, items[index])) return;
  } else if (isSet(value)) {
    let index = 0;
    for (const item of value) if (!visit(index++, item)) return;
  } else if (isMap(value)) {
    for (const [key, item] of value) if (!visit(key, item)) return;
  } else {
    const record = value as Readonly<Record<string, unknown>>;
    for (const key of Object.keys(record)) if (!visit(key, record[key])) return;
  }
}
