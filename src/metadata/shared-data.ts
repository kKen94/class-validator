import type { AnyClass, ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';
import { getGlobalSlot } from '../utils/global-slot.util.js';
import type { ConstraintMetadata } from './constraint-metadata.js';
import type { ValidationMetadata } from './validation-metadata.js';

/**
 * The validation rules that every copy of class-validator 2.x loaded in one process shares, such as its ESM and its
 * CommonJS builds: plain data under `Symbol.for('@kken94/class-validator.metadata-storage.v2')` of the global object.
 * Each copy reads and changes it with code of its own, its `MetadataStorage`, so that a copy never calls a method that
 * the copy that created the data lacks. The first copy to load creates it, and the others use it, whatever their
 * release.
 *
 * Within 2.x the shape only gains fields. The release that adds one must also add it to the data of an earlier 2.x,
 * which lacks it, instead of refusing that data; the copies that do not know the field leave it alone. Changing or
 * removing a field takes a new major version and a new key.
 */
export interface SharedData {
  /** The version of this shape: 2 in every 2.x release. */
  readonly version: 2;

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

  /**
   * By instance, the keys of its plain object that it did not take, such as that of an excluded property: each with
   * those that lead to it, the outermost first. `plainToInstance` of `@kken94/class-transformer` 2.x writes them for
   * the classes with rules, and the `forbidNonWhitelisted` option reports them, since the instance does not show them.
   */
  readonly droppedKeys: WeakMap<object, readonly (readonly [string, ...string[]])[]>;
}

/**
 * The key of the shared data on the global object. It is this fork's own, so that upstream class-validator, loaded next
 * to it, keeps its rules apart, and the `.v2` names the shape of the data, which every 2.x release keeps.
 */
const SHARED_DATA_KEY = Symbol.for('@kken94/class-validator.metadata-storage.v2');

/**
 * Tells data of this shape, which another copy may have created. Map, WeakMap and WeakSet are the same classes for
 * every copy in the process.
 */
function isSharedData(value: unknown): value is SharedData {
  return (
    typeof value === 'object' &&
    value !== null &&
    Reflect.get(value, 'version') === 2 &&
    Reflect.get(value, 'validations') instanceof Map &&
    Reflect.get(value, 'constraints') instanceof Map &&
    Reflect.get(value, 'imported') instanceof WeakSet &&
    Reflect.get(value, 'places') instanceof WeakMap &&
    typeof Reflect.get(value, 'lastPlace') === 'number' &&
    Reflect.get(value, 'droppedKeys') instanceof WeakMap
  );
}

function createSharedData(): SharedData {
  return {
    version: 2,
    validations: new Map(),
    constraints: new Map(),
    imported: new WeakSet(),
    places: new WeakMap(),
    lastPlace: 0,
    droppedKeys: new WeakMap(),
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
    last = getGlobalSlot(SHARED_DATA_KEY, isSharedData, createSharedData);
  }
  return last;
}
