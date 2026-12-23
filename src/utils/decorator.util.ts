import type { AnyClass } from '../interfaces/class-constructor.type.js';
import { getMetadataStorage } from '../metadata/metadata-storage.js';
import { addStandardEntry, type StandardEntry } from '../metadata/standard-metadata.js';
import { createValidationMetadata } from '../metadata/validation-metadata.js';
import { customValidationArgs } from '../metadata/register-decorator.js';
import { nextPlace, setPlace } from '../metadata/rule-places.js';
import type { ValidateByOptions } from '../decorators/common/validate-by.decorator.js';
import type { MemberDecorator } from '../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../interfaces/validation-options.interface.js';

/**
 * Tells the context of a standard decorator from the property key that `experimentalDecorators` pass.
 */
export function isDecoratorContext(value: unknown): value is DecoratorContext {
  return typeof value === 'object' && value !== null && 'kind' in value;
}

function rejectMember(decorator: string, member: string, name: PropertyKey): never {
  throw new TypeError(
    `${decorator} cannot decorate the ${member} ${String(name)}: only public instance properties are validated.`,
  );
}

/**
 * The property a standard decorator applies to. The validation reads and reports public instance properties only, so
 * any other member would get rules that never run.
 */
export function getPropertyName(decorator: string, context: DecoratorContext): string {
  if (context.kind === 'class') throw new TypeError(`${decorator} cannot decorate a class.`);
  if (context.kind === 'method') rejectMember(decorator, 'method', context.name);
  if (context.private) rejectMember(decorator, 'private member', context.name);
  if (context.static) rejectMember(decorator, 'static member', context.name);
  if (typeof context.name === 'symbol') rejectMember(decorator, 'symbol-named member', context.name);
  return context.name;
}

/**
 * The class and the property an `experimentalDecorators` member decorator applies to: it gets the prototype that holds
 * the member, and the descriptor of methods, getters and setters. Only public instance properties are validated.
 */
export function getLegacyMember(
  decorator: string,
  target: unknown,
  key: unknown,
  descriptor: unknown,
): { target: AnyClass; propertyName: string } {
  if (key === undefined) throw new TypeError(`${decorator} cannot decorate a class.`);
  const name = key as PropertyKey;
  // A static member gets the class itself, an instance member its prototype.
  if (typeof target === 'function') rejectMember(decorator, 'static member', name);
  if (typeof name === 'symbol') rejectMember(decorator, 'symbol-named member', name);
  if (typeof (descriptor as PropertyDescriptor | undefined)?.value === 'function') {
    rejectMember(decorator, 'method', name);
  }
  // A name written as a number, such as `1`, comes as that number.
  return { target: (target as object).constructor as AnyClass, propertyName: String(name) };
}

/**
 * Makes a property decorator that works with both decorator implementations. `build` describes the rule of the
 * decorated property; it runs when the decorator is applied, so that a misused constraint fails when the class is
 * defined. With `experimentalDecorators` the rule goes to the storage at once. A standard decorator runs before its
 * class exists, so the rule waits in the decorator metadata of the class, and the storage reads it from there the
 * first time it looks the class up. Either way the rule takes the place among the rules of its property that the
 * decorator took when it was made, which is the order the decorators are written in.
 */
export function propertyDecorator(
  decorator: string,
  build: (propertyName: string) => Omit<StandardEntry, 'propertyName'>,
): MemberDecorator {
  const place = nextPlace();
  const decorate = (target: unknown, key: unknown, descriptor?: unknown): void => {
    if (isDecoratorContext(key)) {
      const propertyName = getPropertyName(decorator, key);
      addStandardEntry(decorator, key, { ...build(propertyName), propertyName }, place);
    } else {
      const member = getLegacyMember(decorator, target, key, descriptor);
      const metadata = createValidationMetadata({ ...build(member.propertyName), ...member });
      setPlace(metadata, place);
      getMetadataStorage().addValidationMetadata(metadata);
    }
  };
  // One implementation serves both decorator implementations; the signatures say which arguments each passes.
  return decorate;
}

/** Throws unless a decorator was given a function as its condition, which a cycle of imports can leave undefined. */
export function checkCondition(decorator: string, condition: unknown): void {
  if (typeof condition !== 'function') {
    throw new TypeError(`${decorator} takes a function that returns a boolean, not ${String(condition)}.`);
  }
}

/** The names of the options that every rule has. */
const VALIDATION_OPTIONS = ['message', 'each', 'groups', 'always', 'context', 'validateIf'];

/**
 * Throws when a decorator got its validation options in the place of the options of its check. TypeScript refuses them
 * there; in JavaScript the rule would lose them, and with its groups apply to every validation.
 */
export function checkOptions(decorator: string, options: object | undefined): void {
  const misplaced = VALIDATION_OPTIONS.find(name => options !== undefined && name in options);
  if (misplaced === undefined) return;
  throw new TypeError(
    `${decorator} takes the ${misplaced} option in its last argument, after the options of the check.`,
  );
}

/**
 * ValidateBy for the decorators of this package: the errors of a misplaced one name it as it is written, such as
 * `@IsString()`, and its rule says that its validator is built in.
 */
export function namedValidateBy(
  decorator: string,
  options: ValidateByOptions,
  validationOptions: ValidationOptions | undefined,
): MemberDecorator {
  return propertyDecorator(decorator, () => ({ ...customValidationArgs(options, validationOptions), builtIn: true }));
}
