import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import { isRecord } from '../utils/index.js';
import { clientKeys } from './client-names.js';
import { setSegment } from './error-segments.js';
import { ValidationError } from './validation-error.js';
import { limitOf } from './validation-path.js';
import type { Failure, Run } from './validation-run.js';

/** An error that receives children. */
interface ErrorPlace {
  readonly error: ValidationError;
  /** The properties among its children, by the key of the client: only with the `propertyPath` option. */
  byKey?: Map<string, ErrorPlace>;
}

/**
 * Makes the errors of the values that failed. With the `propertyPath` option they follow the document of the client:
 * a property has an error for each key that leads to it, and the properties that share a key share its error.
 */
export class ErrorBuilder {
  readonly #options: ValidatorOptions;
  readonly #exposeTarget: boolean;
  readonly #exposeValue: boolean;
  readonly #exposeConstraints: boolean;
  readonly #maxErrors: number;
  /** How many values with failures of their own the errors tell so far. */
  #count = 0;

  constructor(options: ValidatorOptions) {
    const { target = false, value = true, constraintValues = false } = options.validationError ?? {};
    this.#options = options;
    this.#exposeTarget = target;
    this.#exposeValue = value;
    this.#exposeConstraints = constraintValues;
    this.#maxErrors = limitOf(options, 'maxErrors');
  }

  /** The errors of the values that failed among those that the value of a run holds. */
  errorsIn(run: Run): ValidationError[] {
    const all = new ValidationError();
    const errors: ValidationError[] = [];
    all.children = errors;
    this.#addChildren(run, { error: all });
    return errors;
  }

  #addChildren({ children = [] }: Run, place: ErrorPlace): void {
    // What fails first depends on the promises, and on the rules of the whole object, which run last.
    children.sort((first, second) => first.order - second.order);
    for (const child of children) if (this.#isTold(child)) this.#add(child, place);
  }

  /**
   * Whether the errors tell that a value failed. The async rules of all the items of a collection start before one of
   * them fails, so that more items can fail than the `maxErrors` option asks for: the errors tell the first ones.
   */
  #isTold({ kind, failures, children = [] }: Run): boolean {
    if (this.#count < this.#maxErrors) return true;
    return kind !== 'item' && (failures !== undefined || children.some(child => this.#isTold(child)));
  }

  #add(run: Run, parent: ErrorPlace): void {
    if (run.failures !== undefined) this.#count++;
    const place = this.#placeOf(run, parent);
    this.#describe(place.error, run);
    for (const failure of run.failures ?? []) this.#addFailure(place.error, failure);
    this.#addChildren(run, place);
  }

  #placeOf(run: Run, parent: ErrorPlace): ErrorPlace {
    if (run.kind === 'property') return this.#propertyPlace(run, parent);
    // The error of an object as a whole has an empty property, and no key of its own.
    const error = addChild(parent.error, run.kind === 'item' ? String(run.key) : '');
    if (run.kind === 'item') setSegment(error, run.key);
    return { error };
  }

  /** The place of a property under the keys of the client, one level for each key. */
  #propertyPlace(run: Run, parent: ErrorPlace): ErrorPlace {
    let place = parent;
    for (const key of clientKeys(this.#options, run.object, run.property)) {
      let next = place.byKey?.get(key);
      if (next === undefined) {
        next = { error: addChild(place.error, key) };
        setSegment(next.error, key);
        // A Map finds a key at once, however many the client sent. Without the option, each property has its own key.
        if (this.#options.propertyPath !== undefined) (place.byKey ??= new Map()).set(key, next);
      }
      place = next;
    }
    return place;
  }

  #describe(error: ValidationError, run: Run): void {
    const { kind, object, value, holder, access } = run;
    if (this.#exposeTarget) {
      // The error of an item points to its collection, while its rules get the object that holds the property.
      const target = kind === 'item' ? holder?.value : object;
      if (kind !== 'unknown' || target === value) error.target = target as object;
    }
    if (this.#exposeValue && kind !== 'unknown') error.value = value;
    // Nothing looks into the value of a property that the whitelist refuses.
    error.children ??= access === 'refused' ? undefined : [];
  }

  #addFailure(error: ValidationError, { key, message, context, constraints }: Failure): void {
    (error.constraints ??= {})[key] = message;
    if (this.#exposeConstraints) setConstraintValues(error, key, constraints);
    if (context === undefined) return;
    const contexts = (error.contexts ??= {});
    const previous = contexts[key];
    // Two failures under one key merge their contexts when both are plain objects; any other value is kept as it is.
    contexts[key] = isRecord(previous) && isRecord(context) ? { ...previous, ...context } : context;
  }
}

function addChild(parent: ValidationError, property: string): ValidationError {
  const error = new ValidationError();
  error.property = property;
  (parent.children ??= []).push(error);
  return error;
}

/** Keeps the constraints of the rule whose message stays under a key: a later one without any leaves none. */
function setConstraintValues(error: ValidationError, key: string, constraints: unknown[]): void {
  if (constraints.length > 0) (error.constraintValues ??= {})[key] = constraints;
  else if (error.constraintValues !== undefined) Reflect.deleteProperty(error.constraintValues, key);
}
