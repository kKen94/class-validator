import type { AnyClass } from '../interfaces/class-constructor.type.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import { ALLOW_IF } from '../metadata/condition-entries.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import { itemRulesOf } from '../metadata/rule-lists.js';
import { getSharedData } from '../metadata/shared-data.js';
import { classOf, hasItems, isCollection, isPromise, isTupleOf, visitItems } from '../utils/index.js';
import { type ClassRules, ClassRulesLookup, NO_CLASS_RULES } from './class-rules-lookup.js';
import { ErrorBuilder } from './error-builder.js';
import { PendingWork, type Scope, settleScope } from './pending-work.js';
import { RuleRunner } from './rule-runner.js';
import {
  acceptTrial,
  findKnown,
  type KnownObjects,
  knownTo,
  removeProperty,
  removeRefused,
  shareObjects,
  startObject,
  startTrial,
  type TriedObject,
} from './union-trial.js';
import type { ValidationError } from './validation-error.js';
import { closesCycle, enter, enterAlternative, limitOf, type Path } from './validation-path.js';
import {
  adopt,
  byOrder,
  firstMessage,
  hasPassed,
  itemRun,
  leaveUnchecked,
  type ObjectPlace,
  objectRun,
  partRun,
  propertyRun,
  type Run,
  startRun,
} from './validation-run.js';
import { type Check, type ItemRules, NO_RULES, type UnionCheck, type ValueRules } from './value-rules.js';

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
  /** The trial of the object, when an alternative of `@AnyOf()` validates it. */
  readonly tried: TriedObject | undefined;
}

/** The union of a rule of `@AnyOf()` on a value, while its alternatives are tried. */
interface Union {
  readonly run: Run;
  readonly check: UnionCheck;
  /** The place of what an alternative finds among the runs of the value. */
  readonly order: number;
  readonly known: KnownObjects;
  /** The alternatives that failed, which are the first ones. */
  readonly failed: Run[];
}

const NO_PROPERTIES: ReadonlySet<string> = new Set();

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
  #validateObject(holder: Run, whitelist: boolean, tried?: TriedObject): void {
    const { value, path: parent } = holder;
    const target = classOf(value);
    const rules = target === undefined ? undefined : this.#classes.find(target);
    if (target === undefined || rules === undefined) {
      this.#validateUnknown(holder, whitelist, tried);
      return;
    }

    // classOf found a class, so the value is an object.
    const object = value as object;
    // An object with object rules opens a scope, which collects the work that its object rules wait for.
    const scope: ObjectScope | undefined =
      rules.objectChecks.length > 0 ? { pending: [], parent: parent.scope, runs: new Map() } : undefined;
    const path = enter(parent, object, this.#maxDepth, scope, tried);
    const selects = this.#selectionOf(object, target, holder === this.#start);
    const walk: ObjectWalk = { object, targetName: target.name, holder, path, rules, selects, scope, tried };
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
  #validateUnknown(holder: Run, whitelist: boolean, tried: TriedObject | undefined): void {
    const { value, path } = holder;
    const object = typeof value === 'object' && value !== null ? value : undefined;
    if (this.#options.forbidUnknownValues !== false) {
      this.#runner.report(objectRun('unknown', object ?? {}, '', value, holder, path), 'unknownValue');
    } else if (whitelist && object !== undefined) {
      // The whitelist still applies: no property of such an object has rules.
      const place: ObjectPlace = { object, targetName: classOf(object)?.name ?? '', holder, path };
      this.#whitelist({ ...place, rules: NO_CLASS_RULES, selects: undefined, scope: undefined, tried });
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
    // The keys that the object did not take are not there to be removed.
    const dropped = forbidNonWhitelisted ? getSharedData().droppedKeys.get(object) : undefined;
    for (const keys of dropped ?? []) {
      const last = keys.reduce((_outer, key) => key);
      this.#report(propertyRun(walk, last, NO_RULES, 'refused', keys));
    }
    return refused;
  }

  /**
   * Removes a property that an object may not have, or reports it with the `forbidNonWhitelisted` option. In an
   * alternative of `@AnyOf()` the removal waits: one that fails must leave the object as it is for the next.
   */
  #refuse(walk: ObjectWalk, property: string): void {
    if (this.#options.forbidNonWhitelisted) {
      const run = propertyRun(walk, property, NO_RULES, 'refused');
      // The object rules do not read a property that is refused, whether the errors tell it or not.
      walk.scope?.runs.set(property, run);
      this.#report(run);
    } else if (walk.tried === undefined) {
      removeProperty(walk.object, property);
    } else {
      walk.tried.removals.push(property);
    }
  }

  /** Reports a key that an object may not have, within the `maxErrors` option. */
  #report(run: Run): void {
    if (run.path.counts.failures < this.#maxErrors) this.#runner.report(run, 'whitelistValidation');
    else leaveUnchecked(run);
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
      // The conditions that a rule of @ValidateEach() lists apply when that rule does.
      if (run.answers?.get(condition) === false) continue;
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
   * Runs the checks of a value from one of them on, and then validates what the value holds. Where the first failure
   * ends the validation of the value, a check that answers with a promise holds the next ones until it settles, so that
   * a later rule, such as a lookup in a database, never runs for a value that an earlier rule rejected. A union always
   * holds them: they take what it found about the objects in the value, whose properties they may remove.
   *
   * @param isSkipped - Whether the skip options leave the value out: only `@IsDefined()` runs then.
   */
  #runChecks(run: Run, isSkipped: boolean, from: number): void {
    const checks = isSkipped ? run.rules.defined : run.rules.checks;
    let index = from;
    for (let check = checks[index]; check !== undefined; check = checks[++index]) {
      if (this.#isOver(run)) return;
      if (!this.#runner.applies(run, check.metadata)) continue;
      const pending = this.#runCheck(run, check);
      if (pending !== undefined && (check.alternatives !== undefined || this.#endsAtFirstFailure(run))) {
        const others = pending.then(() => {
          // An alternative of @AnyOf() keeps what its validators throw for the end of the validation.
          if (!this.#work.hasThrown) this.#runChecks(run, isSkipped, index + 1);
        });
        this.#work.defer(others, run.path.scope);
        return;
      }
    }
    if (!isSkipped) this.#validateInside(run);
  }

  /** Runs a check of a value. Returns the promise of its outcome when it has work to wait for. */
  #runCheck(run: Run, check: Check | UnionCheck): Promise<void> | undefined {
    if (check.alternatives !== undefined) {
      return this.#tryAlternatives({ run, check, order: run.path.counts.places++, known: knownTo(run), failed: [] });
    }
    const { positions, metadata } = check;
    if (positions !== undefined && isTupleOf(run.value, positions.length)) (run.tuples ??= []).push(positions);
    return this.#runner.check(run, check, this.#runner.argumentsOf(run, metadata.constraints), run.path.scope);
  }

  /** Whether the first failure ends the validation of a value: with stopAtFirstError, and in an alternative. */
  #endsAtFirstFailure(run: Run): boolean {
    return this.#stopAtFirstError || run.kind === 'alternative';
  }

  /**
   * Whether a failure ended the validation of a value. An alternative of `@AnyOf()` ends when a rule about the value
   * itself failed, not for what it finds inside: that is what tells whether it was meant.
   */
  #isOver(run: Run): boolean {
    return this.#stopAtFirstError ? run.hasFailed : run.kind === 'alternative' && run.failures !== undefined;
  }

  /**
   * Tries the alternatives of a union that are left, in their order, until the value passes one. Each waits for its own
   * work, so that a query of the next never runs for a value that passes this one. Returns the promise of the outcome
   * when there is work to wait for.
   */
  #tryAlternatives(union: Union): Promise<void> | undefined {
    const { run, check, order, known, failed } = union;
    const rules = check.alternatives[failed.length];
    if (rules === undefined) {
      this.#failUnion(union);
      return undefined;
    }
    const { path } = run;
    const trial = startTrial(known);
    const scope: Scope = { pending: [], parent: path.scope };
    const alternative = partRun('alternative', run, rules, enterAlternative(path, scope, trial), order);
    this.#validateResolved(alternative);
    const end = (): Promise<void> | undefined => {
      if (this.#work.hasThrown) return undefined;
      shareObjects(trial);
      if (!alternative.hasFailed) {
        acceptTrial(trial, path.trial);
        return undefined;
      }
      failed.push(alternative);
      return this.#tryAlternatives(union);
    };
    if (scope.pending.length === 0) return end();
    const outcome = settleScope(scope).then(end);
    this.#work.defer(outcome, path.scope);
    return outcome;
  }

  /**
   * Fails a value that passes no alternative. When one alone failed only inside the value, whose own rules passed, that
   * one was meant, and what it found is what the value failed. Otherwise the failure tells the first message of each.
   */
  #failUnion({ run, check, order, failed }: Union): void {
    const [meant, ...others] = failed.filter(({ failures }) => failures === undefined);
    if (meant !== undefined && others.length === 0) {
      adopt(run, [...(meant.children as readonly Run[])].sort(byOrder), order);
      return;
    }
    // Alternatives often fail with one text, which counts once: twice at each level, nested unions would double it.
    const messages = new Set(failed.map(firstMessage));
    // The dismissDefaultMessages option, or a custom rule, may leave a failure without a message.
    messages.delete('');
    this.#runner.failUnion(run, check.metadata, [...messages], order);
  }

  /** Validates what a value holds, by the rules of its items and as an object. */
  #validateInside(run: Run): void {
    const { rules, tuples } = run;
    if (tuples !== undefined) {
      for (const positions of tuples) if (!this.#isOver(run)) this.#validatePositions(run, positions);
    }
    for (const items of rules.items) if (!this.#isOver(run)) this.#validateItems(run, items);
    if (!this.#isOver(run)) this.#validateNested(run);
  }

  /** Validates the items of a value, which fails itself when it is not the collection that their rules ask for. */
  #validateItems(run: Run, { record, checking, requiring, rules }: ItemRules): void {
    const { value } = run;
    const answers = this.#answersOf(run, checking);
    const isLeft = (rule: ValidationMetadata): boolean => answers?.get(rule) === false;
    if (checking.every(isLeft)) return;
    if (!hasItems(value, record)) {
      const key = record ? 'isObject' : 'isArray';
      // A missing collection fails only when a rule needs it. The decorator that has the same key may already have
      // failed: its message stays.
      if (value === undefined && requiring.every(isLeft)) return;
      if (run.failures?.some(failure => failure.key === key) !== true) this.#runner.report(run, key);
      return;
    }
    const path = this.#enterCollection(run, value);
    if (path !== undefined) visitItems(value, (key, item) => this.#validateItem(run, key, item, rules, path, answers));
  }

  /**
   * What the `validateIf` options of rules with `each` answer. They are about the collection, and asked once. A rule of
   * `@ValidateEach()` that does not apply takes those that it lists with it.
   */
  #answersOf(run: Run, rules: readonly ValidationMetadata[]): Run['answers'] {
    let answers: Map<ValidationMetadata, boolean> | undefined;
    for (const rule of rules) {
      const applies = this.#runner.applies(run, rule);
      if (applies && rule.validateIf === undefined) continue;
      answers ??= new Map();
      answers.set(rule, applies);
      if (!applies) for (const listed of itemRulesOf(rule) ?? []) answers.set(listed, false);
    }
    return answers;
  }

  /** Validates the items of an array by the rules of their positions: a missing one is undefined. */
  #validatePositions(run: Run, positions: readonly ValueRules[]): void {
    const items = run.value as readonly unknown[];
    const path = this.#enterCollection(run, items);
    if (path === undefined) return;
    positions.every((rules, index) => this.#validateItem(run, index, items[index], rules, path, undefined));
  }

  /** The path of the items of a collection. A collection whose validation is in progress further up has none. */
  #enterCollection({ path }: Run, value: object): Path | undefined {
    // It closes a cycle: its errors are reported there.
    return closesCycle(path, value) ? undefined : enter(path, value, this.#maxDepth);
  }

  /** Validates an item, unless enough values failed. Returns whether it was validated. */
  #validateItem(
    holder: Run,
    key: unknown,
    item: unknown,
    rules: ValueRules,
    path: Path,
    answers: Run['answers'],
  ): boolean {
    if (path.counts.failures >= this.#maxErrors) {
      leaveUnchecked(holder);
      return false;
    }
    this.#validateValue(itemRun(holder, key, item, rules, path, answers));
    return true;
  }

  /** Validates a value as one object, for `@ValidateNested()`. */
  #validateNested(run: Run): void {
    const { value, path, rules } = run;
    if (rules.nested.length === 0) return;
    const nested = rules.nested.filter(rule => this.#runner.applies(run, rule));
    if (nested.length === 0) return;
    if (typeof value === 'object' && value !== null && !isCollection(value)) {
      // One in progress further up closes a cycle, as a collection does.
      if (closesCycle(path, value)) return;
      const whitelist = this.#options.whitelist === true && nested.every(rule => rule.whitelist !== false);
      this.#validateOnce(run, value, whitelist);
      return;
    }
    for (const rule of nested) {
      if (this.#isOver(run)) return;
      // A missing object fails only the rules that need it.
      if (value !== undefined || rules.requiring.includes(rule)) this.#runner.report(run, 'nestedValidation', rule);
    }
  }

  /**
   * Validates an object, or takes what an alternative of `@AnyOf()` found about it before: the rules of the object are
   * those of its class.
   */
  #validateOnce(run: Run, object: object, whitelist: boolean): void {
    const { path } = run;
    const { trial } = path;
    const known = findKnown(path, trial?.known ?? run.known, object, whitelist);
    if (known !== undefined) {
      adopt(run, [known.run], path.counts.places++);
      if (trial === undefined) removeRefused(known);
      else trial.objects.add(known);
    } else if (trial === undefined) {
      this.#validateObject(run, whitelist);
    } else {
      const shared = partRun('shared', run, NO_RULES, path, path.counts.places++);
      this.#validateObject(shared, whitelist, startObject(trial, object, shared, whitelist));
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
