// The two ways TypeScript applies decorators, for the checks that decorate classes in JavaScript: experimentalDecorators
// pass the prototype and the name of a member, or the class; standard decorators pass a context, whose metadata object
// becomes the Symbol.metadata of the class.
import '@kken94/class-validator';

// The key of the decorator metadata of a class: the library, loaded above, defines Symbol.metadata when the runtime lacks
// it.
const METADATA = /** @type {SymbolConstructor & { metadata: symbol }} */ (Symbol).metadata;

/**
 * The metadata object that every standard decorator of a class receives: that of a subclass inherits from its parent's.
 *
 * @param {Function} target - The class.
 * @returns {object} The metadata of the class, new when no decorator has run.
 */
const metadataOf = target =>
  Object.hasOwn(target, METADATA)
    ? Reflect.get(target, METADATA)
    : Object.create(Object.getPrototypeOf(target)[METADATA] ?? null);

/**
 * @param {Function} target - The class.
 * @param {object} metadata - Its metadata object, once its decorators have run.
 */
const setMetadata = (target, metadata) =>
  Object.defineProperty(target, METADATA, { value: metadata, enumerable: true, configurable: true, writable: true });

/**
 * Decorates a field as experimentalDecorators do.
 *
 * @param {Function} target - The class.
 * @param {string} property - The name of the field.
 * @param {Function[]} decorators - The decorators of the field, in the order they apply.
 */
export const applyLegacy = (target, property, decorators) => {
  for (const decorator of decorators) decorator(target.prototype, property);
};

/**
 * Decorates a field as standard decorators do.
 *
 * @param {Function} target - The class.
 * @param {string} property - The name of the field.
 * @param {Function[]} decorators - The decorators of the field, in the order they apply.
 */
export const applyStandard = (target, property, decorators) => {
  const metadata = metadataOf(target);
  /** @type {{ has(object: object): boolean; get(object: Record<string, unknown>): unknown; set(): void }} */
  const access = { has: object => property in object, get: object => object[property], set: () => {} };
  const context = { kind: 'field', name: property, static: false, private: false, access, metadata };
  for (const decorator of decorators) decorator(undefined, { ...context, addInitializer: () => {} });
  setMetadata(target, metadata);
};

/**
 * Decorates a class as experimentalDecorators do.
 *
 * @param {Function} target - The class.
 * @param {Function[]} decorators - The decorators of the class, in the order they apply.
 */
export const applyLegacyToClass = (target, decorators) => {
  for (const decorator of decorators) decorator(target);
};

/**
 * Decorates a class as standard decorators do: they get the metadata object that the decorators of its members got.
 *
 * @param {Function} target - The class.
 * @param {Function[]} decorators - The decorators of the class, in the order they apply.
 */
export const applyStandardToClass = (target, decorators) => {
  const metadata = metadataOf(target);
  const context = { kind: 'class', name: target.name, metadata, addInitializer: () => {} };
  for (const decorator of decorators) decorator(target, context);
  setMetadata(target, metadata);
};
