import { closesCycle, type Path } from './validation-path.js';
import type { Run } from './validation-run.js';

// What an alternative of `@AnyOf()` validates is on trial until the alternative ends: only one that passes changes the
// value. The rules of an object are those of its class, whatever alternative meets it, so that the alternatives share
// the outcome: validated by each of them, objects that hold one another would double the work at each level.

/**
 * What the alternatives of the unions of a value that have ended found about the objects they met, which the others
 * take, and `@ValidateNested()` beside the unions. The unions inside another one share its own.
 */
export interface KnownObjects {
  /** The objects for which the whitelist holds. */
  readonly strict: Map<object, TriedObject>;
  readonly open: Map<object, TriedObject>;
}

/** What an alternative of `@AnyOf()` validates, or the validation of an object in it. */
export interface Trial {
  /** The objects validated for it, or known already. */
  readonly objects: Set<TriedObject>;
  /** The values above it that its own led back to. */
  readonly cycles: Set<object>;
  readonly known: KnownObjects;
}

/** An object that an alternative of `@AnyOf()` validates. */
export interface TriedObject extends Trial {
  readonly object: object;
  /** The run that holds what was found. */
  readonly run: Run;
  /** Whether the whitelist holds for the object. */
  readonly whitelist: boolean;
  /** The properties that the whitelist removes from the object once the value has passed the alternative. */
  readonly removals: string[];
}

/** What is known to a union of a value: inside another one, what is known to that one. */
export function knownTo(run: Run): KnownObjects {
  return run.path.trial?.known ?? (run.known ??= { strict: new Map(), open: new Map() });
}

/** Starts the trial of an alternative. */
export function startTrial(known: KnownObjects): Trial {
  return { objects: new Set(), cycles: new Set(), known };
}

/** Starts the trial of an object in the one of an alternative. */
export function startObject(trial: Trial, object: object, run: Run, whitelist: boolean): TriedObject {
  const tried = { ...startTrial(trial.known), object, run, whitelist, removals: [] };
  trial.objects.add(tried);
  return tried;
}

function knownObjects({ strict, open }: KnownObjects, whitelist: boolean): Map<object, TriedObject> {
  return whitelist ? strict : open;
}

/**
 * What an alternative that has ended found about an object, if it holds at this place too: undefined when a limit left
 * a part of the object unchecked and the rest passed, or when the validation stopped at a value that is not above this
 * place.
 */
export function findKnown(
  path: Path,
  objects: KnownObjects | undefined,
  object: object,
  whitelist: boolean,
): TriedObject | undefined {
  const known = objects && knownObjects(objects, whitelist).get(object);
  if (known === undefined || (known.run.isUnchecked && !known.run.hasFailed)) return undefined;
  for (const above of known.cycles) if (!closesCycle(path, above)) return undefined;
  return known;
}

/** Shares what an alternative found about its objects, once it has ended. */
export function shareObjects(trial: Trial): void {
  for (const tried of trial.objects) {
    const known = knownObjects(tried.known, tried.whitelist);
    // An object that was known already has shared those that it holds.
    if (known.get(tried.object) === tried) continue;
    known.set(tried.object, tried);
    shareObjects(tried);
  }
}

/**
 * Removes a property that an object may not have. In strict mode delete throws for a property that cannot be deleted,
 * so that a frozen object fails rather than keeping it.
 */
export function removeProperty(object: object, property: string): void {
  // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- the object may not have the property.
  if (Object.hasOwn(object, property)) delete (object as Record<string, unknown>)[property];
  // An accessor belongs to the class: the object loses the value that its setter received.
  else if (Reflect.get(object, property) !== undefined) Reflect.set(object, property, undefined);
}

/**
 * Ends the trial of an alternative that the value passed. What the whitelist refuses goes now, unless another
 * alternative is still trying the value that holds this one: then it waits for that one.
 */
export function acceptTrial(trial: Trial, around: Trial | undefined): void {
  for (const tried of trial.objects) {
    if (around === undefined) removeRefused(tried);
    else around.objects.add(tried);
  }
}

/**
 * Removes what the whitelist refuses in an object and in those that it holds, once: several of them may hold the same
 * one, and walking it for each would double the work at each level.
 */
export function removeRefused({ object, objects, removals }: TriedObject): void {
  for (const property of removals.splice(0)) removeProperty(object, property);
  for (const tried of objects) {
    objects.delete(tried);
    removeRefused(tried);
  }
}
