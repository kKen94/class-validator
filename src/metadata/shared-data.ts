import type { AnyClass, ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';
import { getGlobalSlot } from '../utils/global-slot.util.js';
import type { ConstraintMetadata } from './constraint-metadata.js';
import type { ValidationMetadata } from './validation-metadata.js';

/**
 * The validation rules that every copy of class-validator 1.x loaded in one process shares, such as its ESM and its
 * CommonJS builds: plain data under `Symbol.for('@kken94/class-validator.metadata-storage.v1')` of the global object.
 * Each copy reads and changes it with code of its own, its `MetadataStorage`, so that a copy never calls a method that
 * the copy that created the data lacks. The first copy to load creates it, and the others use it, whatever their
 * release.
 *
 * Within 1.x the shape only gains fields, and a copy that finds the data without a field it needs adds it: the copies
 * that do not know the field leave it alone. Changing or removing a field takes a new major version and a new key.
 */
export interface SharedData {
  /** The version of this shape: 1 in every 1.x release. */
  readonly version: 1;

  /**
   * The rules of each class itself, without those of its ancestors, in the order they run: what the decorators applied
   * with `experimentalDecorators`, `registerDecorator` and `addValidationMetadata` added, and the rules that standard
   * decorators left on the class, once a copy has read them.
   */
  readonly validations: Map<AnyClass, ValidationMetadata[]>;

  /** What `@ValidatorConstraint` declared about each constraint class. */
  readonly constraints: Map<ClassConstructor<ValidatorConstraintInterface>, ConstraintMetadata[]>;

  /**
   * The classes whose standard decorator rules are in `validations`: the first copy that looks such a class up reads
   * its rules, and the others find them there, so that no rule is added twice.
   */
  readonly imported: WeakSet<AnyClass>;

  /**
   * The place of each rule among the rules of its property, from the order its decorator is written in, so that the
   * decorators of every copy keep one order. A rule without a place, as `registerDecorator` adds it, goes last.
   */
  readonly places: WeakMap<object, number>;

  /** The last place given to a decorator. */
  lastPlace: number;
}

/**
 * The key of the shared data on the global object. It is this fork's own, so that upstream class-validator, loaded next
 * to it, keeps its rules apart, and the `.v1` names the shape of the data, which every 1.x release keeps.
 */
const SHARED_DATA_KEY = Symbol.for('@kken94/class-validator.metadata-storage.v1');

/** The version and the fields that hold the rules: data without them is not of this shape. */
function hasRequiredFields(value: object): boolean {
  return (
    Reflect.get(value, 'version') === 1 &&
    Reflect.get(value, 'validations') instanceof Map &&
    Reflect.get(value, 'constraints') instanceof Map
  );
}

/**
 * The fields that a copy adds when it finds the data without them, as data laid out with the rules only lacks them:
 * the check of the value of each, and its empty value.
 */
const ADDED_FIELDS = [
  { name: 'imported', is: (value: unknown) => value instanceof WeakSet, create: () => new WeakSet() },
  { name: 'places', is: (value: unknown) => value instanceof WeakMap, create: () => new WeakMap() },
  { name: 'lastPlace', is: (value: unknown) => typeof value === 'number', create: () => 0 },
] as const;

/**
 * Tells data of this shape, which the copies can use once this one has added the fields it lacks. Data of another
 * shape, such as the data of another major version, is left as it is. Map, WeakMap and WeakSet are the same classes
 * for every copy in the process.
 */
function completeSharedData(value: object): value is SharedData {
  if (!hasRequiredFields(value)) return false;
  const missing = ADDED_FIELDS.filter(field => Reflect.get(value, field.name) === undefined);
  if (!ADDED_FIELDS.every(field => missing.includes(field) || field.is(Reflect.get(value, field.name)))) return false;
  for (const field of missing) Reflect.set(value, field.name, field.create());
  return true;
}

/** The shared data that another copy left on the global object, or undefined when it has another shape. */
function readSharedData(value: unknown): SharedData | undefined {
  return typeof value === 'object' && value !== null && completeSharedData(value) ? value : undefined;
}

function createSharedData(): SharedData {
  return {
    version: 1,
    validations: new Map(),
    constraints: new Map(),
    imported: new WeakSet(),
    places: new WeakMap(),
    lastPlace: 0,
  };
}

/** The data this copy read last. */
let last: SharedData | undefined;

/**
 * The rules that every copy of this major version shares. The global object is read at each call, so that a copy
 * always works on the data that the others see.
 */
export function getSharedData(): SharedData {
  // The global object usually holds the data this copy read last, which then needs no checks.
  if (last === undefined || Reflect.get(globalThis, SHARED_DATA_KEY) !== last) {
    last = getGlobalSlot(SHARED_DATA_KEY, readSharedData, createSharedData);
  }
  return last;
}
