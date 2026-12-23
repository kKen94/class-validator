import type { AnyClass } from '../interfaces/class-constructor.type.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import { ALLOW_IF } from '../metadata/condition-entries.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import { classOf, hasItems, isCollection, isPromise, visitItems } from '../utils/index.js';
import { type ClassRules, ClassRulesLookup, NO_CLASS_RULES } from './class-rules-lookup.js';
import { ErrorBuilder } from './error-builder.js';
import { PendingWork, type Scope, settleScope } from './pending-work.js';
import { RuleRunner } from './rule-runner.js';
import type { ValidationError } from './validation-error.js';
import { enter, isInPath, limitOf } from './validation-path.js';
import {
  hasPassed,
  itemRun,
  leaveUnchecked,
  type ObjectPlace,
  objectRun,
  propertyRun,
  type Run,
  startRun,
} from './validation-run.js';
import { type Check, type ItemRules, NO_RULES } from './value-rules.js';

/** The scope of an object with object rules, which run once its work has settled. */
interface ObjectScope extends Scope {
  /** The runs of the properties of the object, by name: the object rules read whether they passed. */
  readonly runs: Map<string, Run>;
}

/** An object whose properties are validated by the rules of its class. */
interface ObjectWalk extends ObjectPlace {
  readonly rules: ClassRules;
  /** Whether the `properties` option asks for a property; undefined when it asks for all of them. */
  readonly selects: ((property: string) => boolean) | undefined;
  /** The scope of the object, when it has object rules. */
  readonly scope: ObjectScope | undefined;
}

const NO_PROPERTIES: ReadonlySet<string> = new Set();
const NO_METADATA: ReadonlySet<ValidationMetadata> = new Set();

/**
 * One validation of an object and of the values nested in it. A property and an item of a collection are both values
 * with rules of their own, which the same methods validate: a rule with `each` is a rule of the items.
 */
export class ValidationExecutor {
  readonly #options: ValidatorOptions;
  /** Set for validateSync, which skips async validators and the values of `@ValidatePromise` properties. */
  readonly #sync: boolean;
  readonly #stopAtFirstError: boolean;
  readonly #maxDepth: number;
  readonly #maxErrors: number;
  readonly #classes: ClassRulesLookup;
  readonly #work = new PendingWork();
  readonly #runner: RuleRunner;
  /** The run of the value given to the validation, which holds all the others. */
  readonly #start = startRun();

  constructor(options: ValidatorOptions | undefined, sync: boolean) {
    this.#options = options ?? {};
    this.#sync = sync;
    this.#stopAtFirstError = this.#options.stopAtFirstError === true;
    this.#maxDepth = limitOf(this.#options, 'maxDepth');
    this.#maxErrors = limitOf(this.#options, 'maxErrors');
    this.#classes = new ClassRulesLookup(this.#options);
    this.#runner = new RuleRunner(this.#options, sync, this.#work);
  }

  /**
   * Validates a value. What the pending work finds is known by the time settled resolves.
   */
  execute(value: unknown): void {
    // A value that is not an object has no rules, and only the failure of an unknown value receives the root.
    if ((typeof value === 'object' && value !== null) || typeof value === 'function') this.#runner.root = value;
    this.#start.value = value;
    this.#validateObject(this.#start, this.#options.whitelist === true);
  }

  /**
   * Whether work is pending, for which settled waits: without it, errors gives all of them.
   */
  hasPending(): boolean {
    return this.#work.isPending;
  }

  /**
   * Waits for the pending work, including the work it starts, and then throws the first error that it threw.
   */
  settled(): Promise<void> {
    return this.#work.settled();
  }

  /**
   * The errors of the values that failed, in the order of the values.
   */
  errors(): ValidationError[] {
    return this.#start.hasFailed ? new ErrorBuilder(this.#options).errorsIn(this.#start) : [];
  }

  /** Validates the value of a run as an object, by the rules of its class. */
  #validateObject(holder: Run, whitelist: boolean): void {
    const { value, path: parent } = holder;
    const target = classOf(value);
    const rules = target === undefined ? undefined : this.#classes.find(target);
    if (target === undefined || rules === undefined) {
      this.#validateUnknown(holder, whitelist);
      return;
    }

    // classOf found a class, so the value is an object.
    const object = value as object;
    // An object with object rules opens a scope, which collects the work that its object rules wait for.
    const scope: ObjectScope | undefined =
      rules.objectChecks.length > 0 ? { pending: [], parent: parent.scope, runs: new Map() } : undefined;
    const path = enter(parent, object, this.#maxDepth, scope);
    const selects = this.#selectionOf(object, target, holder === this.#start);
    const walk: ObjectWalk = { object, targetName: target.name, holder, path, rules, selects, scope };
    const refused = whitelist ? this.#whitelist(walk) : NO_PROPERTIES;
    for (const [property, propertyRules] of rules.properties) {
      if (refused.has(property) || selects?.(property) === false) continue;
      const run = propertyRun(walk, property, propertyRules, whitelist ? 'allowed' : undefined);
      scope?.runs.set(property, run);
      this.#validateValue(run);
    }
    if (scope !== undefined) this.#validateWhole(walk, scope);
  }

  /** The test of the `properties` option for an object: a list of names is about the object given to the validation. */
  #selectionOf(object: object, target: AnyClass, isRoot: boolean): ObjectWalk['selects'] {
    const { properties } = this.#options;
    if (typeof properties === 'function') return property => properties(property, target, object);
    if (properties === undefined || !isRoot) return undefined;
    // A Set finds a name at once: an application may list as many as the keys that a client sent.
    const names = new Set(properties);
    return property => names.has(property);
  }

  /** Validates a value whose class has no rules: an unknown value, which fails unless the options accept it. */
  #validateUnknown(holder: Run, whitelist: boolean): void {
    const { value, path } = holder;
    const object = typeof value === 'object' && value !== null ? value : undefined;
    if (this.#options.forbidUnknownValues !== false) {
      this.#runner.report(objectRun('unknown', object ?? {}, '', value, holder, path), 'unknownValue');
    } else if (whitelist && object !== undefined) {
      // The whitelist still applies: no property of such an object has rules.
      const place: ObjectPlace = { object, targetName: classOf(object)?.name ?? '', holder, path };
      this.#whitelist({ ...place, rules: NO_CLASS_RULES, selects: undefined, scope: undefined });
    }
  }

  /**
   * Refuses the properties of an object that its class does not know, and those that `@AllowIf()` does not allow.
   * Returns the latter, whose rules do not run.
   */
  #whitelist(walk: ObjectWalk): ReadonlySet<string> {
    const { rules, selects } = walk;
    const object = walk.object as Record<string, unknown>;
    // Every condition is asked before anything is removed, so that none depends on the order of the properties. It is
    // not asked again for the rules: after a removal it could answer otherwise, and leave the property unchecked.
    const refused = new Set<string>();
    for (const [property, conditions] of rules.allowing) {
      if (selects?.(property) === false) continue;
      const run = propertyRun(walk, property, NO_RULES);
      if (!conditions.every(condition => this.#runner.holds(run, condition))) refused.add(property);
    }
    // An undefined value is no value that somebody sent: a class with the fields of ES2022 holds the key anyway. It is
    // no failure, and the whitelist alone removes the key only when the class does not know the property.
    const isSent = (property: string): boolean => object[property] !== undefined;
    const { forbidNonWhitelisted } = this.#options;
    for (const property of Object.keys(object)) {
      if (rules.properties.has(property) || (forbidNonWhitelisted && !isSent(property))) continue;
      this.#refuse(walk, property);
    }
    for (const property of refused) if (isSent(property)) this.#refuse(walk, property);
    return refused;
  }

  /** Removes a property that an object may not have, or reports it with the `forbidNonWhitelisted` option. */
  #refuse(walk: ObjectWalk, property: string): void {
    const object = walk.object as Record<string, unknown>;
    if (this.#options.forbidNonWhitelisted) {
      const run = propertyRun(walk, property, NO_RULES, 'refused');
      // The object rules do not read a property that is refused, whether the errors tell it or not.
      walk.scope?.runs.set(property, run);
      if (walk.path.counts.failures < this.#maxErrors) this.#runner.report(run, 'whitelistValidation');
      else leaveUnchecked(run);
    } else if (Object.hasOwn(object, property)) {
      // In strict mode delete throws for a property that cannot be deleted, so that a frozen object fails rather than
      // keeping it.
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- the object may not have the property.
      delete object[property];
    } else {
      // An accessor belongs to the class: the object loses the value that its setter received.
      Reflect.set(object, property, undefined);
    }
  }

  /** Validates a value by its rules, once it has resolved for `@ValidatePromise()`. */
  #validateValue(run: Run): void {
    const { value } = run;
    if (!run.rules.awaited || !isPromise(value)) {
      this.#validateResolved(run);
      return;
    }
    // validateSync cannot wait for the value, so it leaves it out.
    if (this.#sync) return;
    const work = Promise.resolve(value).then(resolved => {
      run.value = resolved;
      this.#validateResolved(run);
    });
    this.#work.defer(work, run.path.scope);
  }

  #validateResolved(run: Run): void {
    // A false condition, such as that of @IsOptional() for a missing value, skips every rule of the value.
    for (const condition of run.rules.conditions) {
      if (run.access === 'allowed' && condition.name === ALLOW_IF) continue;
      if (!this.#runner.holds(run, condition)) return;
    }
    // The skip options are about properties, never about the items of a collection.
    this.#runChecks(run, run.kind === 'property' && this.#skips(run.value), 0);
  }

  #skips(value: unknown): boolean {
    const { skipUndefinedProperties, skipNullProperties, skipMissingProperties } = this.#options;
    if (value === undefined) return skipUndefinedProperties === true || skipMissingProperties === true;
    if (value === null) return skipNullProperties === true || skipMissingProperties === true;
    return false;
  }

  /**
   * Runs the checks of a value from one of them on, and then validates what the value holds. With stopAtFirstError
   * the first failure ends the validation of the value, and a check that answers with a promise holds the next ones
   * until it settles, so that a later rule, such as a lookup in a database, never runs for a value that an earlier rule
   * rejected.
   *
   * @param isSkipped - Whether the skip options leave the value out: only `@IsDefined()` runs then.
   */
  #runChecks(run: Run, isSkipped: boolean, from: number): void {
    const checks = isSkipped ? run.rules.defined : run.rules.checks;
    const { scope } = run.path;
    let index = from;
    for (let check = checks[index]; check !== undefined; check = checks[++index]) {
      if (this.#isOver(run)) return;
      if (!this.#runner.applies(run, check.metadata)) continue;
      const args = this.#runner.argumentsOf(run, check.metadata.constraints);
      const pending = this.#runner.check(run, check, args, scope);
      if (pending !== undefined && this.#stopAtFirstError) {
        const others = pending.then(() => {
          this.#runChecks(run, isSkipped, index + 1);
        });
        this.#work.defer(others, scope);
        return;
      }
    }
    if (isSkipped) return;
    for (const items of run.rules.items) if (!this.#isOver(run)) this.#validateItems(run, items);
    if (!this.#isOver(run)) this.#validateNested(run);
  }

  /** With stopAtFirstError, the first failure ends the validation of a value. */
  #isOver(run: Run): boolean {
    return this.#stopAtFirstError && run.hasFailed;
  }

  /** Validates the items of a value, which fails itself when it is not the collection that their rules ask for. */
  #validateItems(run: Run, { record, checking, requiring, rules }: ItemRules): void {
    const { value, path: parent } = run;
    // The validateIf option of a rule with each is about the collection, and asked once.
    const conditional = checking.filter(rule => !this.#runner.applies(run, rule));
    const left = conditional.length > 0 ? new Set(conditional) : NO_METADATA;
    if (left.size === checking.length) return;
    if (!hasItems(value, record)) {
      const key = record ? 'isObject' : 'isArray';
      // A missing collection fails only when a rule needs it. The decorator that has the same key may already have
      // failed: its message stays.
      if (value === undefined && requiring.every(rule => left.has(rule))) return;
      if (run.failures?.some(failure => failure.key === key) !== true) this.#runner.report(run, key);
      return;
    }
    // A value whose validation is in progress further up closes a cycle: its errors are reported there.
    if (isInPath(parent, value)) return;
    const path = enter(parent, value, this.#maxDepth);
    visitItems(value, (key, item) => {
      if (path.counts.failures >= this.#maxErrors) {
        leaveUnchecked(run);
        return false;
      }
      this.#validateValue(itemRun(run, key, item, rules, path, left));
      return true;
    });
  }

  /** Validates a value as one object, for `@ValidateNested()`. */
  #validateNested(run: Run): void {
    const { value, path, rules } = run;
    if (rules.nested.length === 0) return;
    const nested = rules.nested.filter(rule => this.#runner.applies(run, rule));
    if (nested.length === 0) return;
    if (typeof value === 'object' && value !== null && !isCollection(value)) {
      // One in progress further up closes a cycle, as a collection does.
      if (isInPath(path, value)) return;
      const whitelist = this.#options.whitelist === true && nested.every(rule => rule.whitelist !== false);
      this.#validateObject(run, whitelist);
      return;
    }
    for (const rule of nested) {
      if (this.#isOver(run)) return;
      // A missing object fails only the rules that need it.
      if (value !== undefined || rules.requiring.includes(rule)) this.#runner.report(run, 'nestedValidation', rule);
    }
  }

  /**
   * Runs the object rules of an object once its properties have been validated: at once when they started no work,
   * otherwise once that work, and the work nested under it, has settled, as work of the enclosing scope.
   */
  #validateWhole(walk: ObjectWalk, scope: ObjectScope): void {
    const start = (): void => {
      // After a validator threw, the validation rejects, and the object rules would run for nothing.
      if (this.#work.hasThrown) return;
      const { object, targetName, holder, rules } = walk;
      const checks = rules.objectChecks.filter(check => this.#isReady(walk, scope, check.metadata));
      const whole = objectRun('object', object, targetName, object, holder, holder.path);
      this.#runObjectRules(walk, scope, whole, checks, 0);
    };
    if (scope.pending.length === 0) start();
    else this.#work.defer(settleScope(scope).then(start), scope.parent);
  }

  /**
   * Whether an object rule runs: the properties that it reads are validated, and all of them passed. A rule that lists
   * none reads the whole object, which a list of names in the `properties` option leaves in part unchecked, while a
   * function says what the object has. The failures of the other object rules do not count: they never make a value unfit
   * to read.
   */
  #isReady({ selects }: ObjectWalk, { runs }: ObjectScope, { properties }: ValidationMetadata): boolean {
    if (properties !== undefined) {
      return properties.every(property => {
        const run = runs.get(property);
        return selects?.(property) !== false && (run === undefined || hasPassed(run));
      });
    }
    if (selects !== undefined && typeof this.#options.properties !== 'function') return false;
    return [...runs.values()].every(hasPassed);
  }

  /**
   * Runs object rules from one of them on. A rule reports on the object, or on the property that its `property` option
   * names. With stopAtFirstError, a rule is skipped when what it reports on already failed, and one that answers with a
   * promise holds the next ones.
   */
  #runObjectRules(walk: ObjectWalk, scope: ObjectScope, whole: Run, checks: readonly Check[], from: number): void {
    let index = from;
    for (let check = checks[index]; check !== undefined; check = checks[++index]) {
      const { errorProperty, constraints } = check.metadata;
      let run = errorProperty === undefined ? whole : scope.runs.get(errorProperty);
      if (errorProperty !== undefined && run === undefined) {
        run = propertyRun(walk, errorProperty, NO_RULES);
        scope.runs.set(errorProperty, run);
      }
      if (run === undefined || (this.#stopAtFirstError && run.failures !== undefined)) continue;
      const args = { ...this.#runner.argumentsOf(whole, constraints), property: errorProperty ?? '' };
      const pending = this.#runner.check(run, check, args, scope.parent);
      if (pending !== undefined && this.#stopAtFirstError) {
        const others = pending.then(() => {
          this.#runObjectRules(walk, scope, whole, checks, index + 1);
        });
        this.#work.defer(others, scope.parent);
        return;
      }
    }
  }
}
