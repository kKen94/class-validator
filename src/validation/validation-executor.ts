import type { AnyClass } from '../interfaces/class-constructor.type.js';
import { getFromContainer } from './container.js';
import { getMetadataStorage } from '../metadata/metadata-storage.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import { classOf, entriesOf, isPromise, isRecord, itemsOf } from '../utils/index.js';
import type { ValidationArguments } from '../interfaces/validation-arguments.interface.js';
import { ValidationError } from './validation-error.js';
import { ValidationDepthExceededError } from './validation-depth-exceeded-error.js';
import { VALIDATE_OBJECT, ValidationTypes } from '../constants/validation-types.constant.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import { DEFAULT_MESSAGES, failureMessage, nestedValidationMessage } from './failure-messages.js';
import {
  type Path,
  type Scope,
  hasConstraints,
  hasFailure,
  isInPath,
  maxDepthOf,
  settleScope,
} from './validation-path.js';
import {
  type Check,
  type ClassRules,
  type Condition,
  type ObjectRun,
  type PropertyRun,
  readsFailure,
} from './validation-runs.js';

/**
 * The rules by property of an object whose class has none. Without a prototype, keys such as `constructor` find no
 * rules either.
 */
const NO_RULES = Object.freeze(Object.create(null) as Record<string, ValidationMetadata[]>);

/**
 * One validation of an object and of the values nested in it.
 */
export class ValidationExecutor {
  readonly #storage = getMetadataStorage();
  readonly #options: ValidatorOptions;
  /** Set for validateSync, which skips async validators and the values of `@ValidatePromise` properties. */
  readonly #sync: boolean;
  readonly #exposeTarget: boolean;
  readonly #exposeValue: boolean;
  readonly #maxDepth: number;
  /** The rules of each class that the validation met, looked up once. */
  readonly #rules = new Map<AnyClass, ClassRules | undefined>();
  /** The work that validate waits for: async validators, and the values of `@ValidatePromise` properties. */
  readonly #pending: Promise<void>[] = [];
  /** The object given to the validation, which every rule receives as `root`. */
  #root: object = {};
  /** The first error thrown by pending work. */
  #failure: { reason: unknown } | undefined;

  constructor(options: ValidatorOptions | undefined, sync: boolean) {
    this.#options = options ?? {};
    this.#sync = sync;
    const { target, value } = this.#options.validationError ?? {};
    this.#exposeTarget = target ?? false;
    this.#exposeValue = value ?? true;
    this.#maxDepth = maxDepthOf(this.#options);
  }

  /**
   * Validates a value and returns the list that receives its errors. The errors of async validators arrive by the
   * time settled resolves.
   */
  execute(value: unknown): ValidationError[] {
    const errors: ValidationError[] = [];
    // A value that is not an object has no rules, and only the failure of an unknown value receives the root.
    if ((typeof value === 'object' && value !== null) || typeof value === 'function') this.#root = value;
    this.#validateObject(value, errors, undefined);
    return errors;
  }

  /**
   * Whether work is pending, for which settled waits: without it, the errors that execute returned are complete.
   */
  hasPending(): boolean {
    return this.#pending.length > 0;
  }

  /**
   * Waits for the pending work, including the work it starts, and then throws the first error that it threw.
   */
  async settled(): Promise<void> {
    while (this.#pending.length > 0) await Promise.all(this.#pending.splice(0));
    if (this.#failure) throw this.#failure.reason;
  }

  /** Defers work that validate waits for, and that the object rules of the scope given wait for. */
  #defer(work: Promise<void>, scope: Scope | undefined): void {
    // The rejection is kept for settled, so that work nobody waits for, after a validator threw, is never unhandled.
    const caught = work.catch((reason: unknown) => {
      this.#failure ??= { reason };
    });
    this.#pending.push(caught);
    scope?.pending.push(caught);
  }

  /**
   * The step into an object or a collection whose properties or items the validation walks: one level deeper, within
   * the `maxDepth` option. The work deferred under it joins the scope given, the one of the parent by default.
   */
  #enter(value: object, parent: Path | undefined, scope = parent?.scope): Path {
    const depth = (parent?.depth ?? 0) + 1;
    if (depth > this.#maxDepth) throw new ValidationDepthExceededError(this.#maxDepth);
    return { value, parent, depth, scope };
  }

  /**
   * The rules of a class for the groups of this validation, or undefined when neither the class nor its ancestors
   * have rules. A class whose rules all belong to other groups is known, and has nothing to check.
   */
  #rulesOf(target: AnyClass): ClassRules | undefined {
    if (this.#rules.has(target)) return this.#rules.get(target);
    const storage = this.#storage;
    const { groups, always = false, strictGroups = false } = this.#options;
    const metadatas = storage.getTargetValidationMetadatas(target, always, strictGroups, groups);
    const objectRules = storage.getTargetObjectValidationMetadatas(target, always, strictGroups, groups);
    const known =
      metadatas.length > 0 ||
      objectRules.length > 0 ||
      storage.getTargetValidationMetadatas(target, false, false).length > 0 ||
      storage.getTargetObjectValidationMetadatas(target, false, false).length > 0;
    let rules: ClassRules | undefined;
    if (known) {
      const byProperty = storage.groupByPropertyName(metadatas);
      // The rules of a property run in the order they are written, those of the ancestors first, from the root down.
      // The storage lists the class's own first, so that its properties come first, and the sort is stable.
      const isOwn = (metadata: ValidationMetadata): number => Number(metadata.target === target);
      for (const list of Object.values(byProperty)) {
        if (list.some(metadata => metadata.target !== target))
          list.sort((first, second) => isOwn(first) - isOwn(second));
      }
      rules = { byProperty, objectChecks: objectRules.flatMap(rule => this.#checksOf(rule, VALIDATE_OBJECT)) };
    }
    this.#rules.set(target, rules);
    return rules;
  }

  #validateObject(value: unknown, errors: ValidationError[], parent: Path | undefined): void {
    const target = classOf(value);
    const rules = target === undefined ? undefined : this.#rulesOf(target);
    if (rules === undefined) {
      if (this.#options.forbidUnknownValues !== false) errors.push(this.#unknownValueError(value));
      // Without the unknown value error, the whitelist still applies: no property of such an object has rules.
      else if (this.#options.whitelist && typeof value === 'object' && value !== null) {
        this.#whitelist(value as Record<string, unknown>, NO_RULES, errors);
      }
      return;
    }

    // classOf found a class, so the value is an object.
    const object = value as Record<string, unknown>;
    const { byProperty, objectChecks } = rules;
    // An object with object rules opens a scope, which collects the work that its object rules wait for.
    const scope: Scope | undefined = objectChecks.length > 0 ? { pending: [], parent: parent?.scope } : undefined;
    const path = this.#enter(object, parent, scope ?? parent?.scope);
    if (this.#options.whitelist) this.#whitelist(object, byProperty, errors);

    for (const [propertyName, propertyMetadatas] of Object.entries(byProperty)) {
      const propertyValue = object[propertyName];
      if (
        propertyValue instanceof Promise &&
        propertyMetadatas.some(metadata => metadata.type === ValidationTypes.PROMISE_VALIDATION)
      ) {
        // validateSync cannot wait for the value, so it leaves the property out.
        if (!this.#sync) {
          this.#defer(
            propertyValue.then((resolved: unknown) => {
              this.#validateProperty(object, resolved, propertyName, propertyMetadatas, errors, path);
            }),
            path.scope,
          );
        }
      } else {
        this.#validateProperty(object, propertyValue, propertyName, propertyMetadatas, errors, path);
      }
    }
    if (scope !== undefined) this.#validateWhole(object, objectChecks, errors, scope);
  }

  #whitelist(
    object: Record<string, unknown>,
    byProperty: Readonly<Record<string, ValidationMetadata[]>>,
    errors: ValidationError[],
  ): void {
    for (const propertyName of Object.keys(object)) {
      if (propertyName in byProperty) continue;
      if (this.#options.forbidNonWhitelisted) {
        const value = object[propertyName];
        const error = this.#propertyError(object, value, propertyName);
        error.children = undefined;
        // The name comes from the input: the message quotes it, so that it cannot forge a line or a color in a log.
        const args = this.#argumentsOf(object, value, propertyName, []);
        this.#fail(error, ValidationTypes.WHITELIST, undefined, args, () => DEFAULT_MESSAGES.whitelistValidation);
        errors.push(error);
      } else {
        // In strict mode delete throws for a property that cannot be deleted, so that a frozen object fails rather than
        // keeping it.
        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- the property is one that no rule names.
        delete object[propertyName];
      }
    }
  }

  #validateProperty(
    object: object,
    value: unknown,
    propertyName: string,
    metadatas: ValidationMetadata[],
    errors: ValidationError[],
    path: Path,
  ): void {
    const error = this.#propertyError(object, value, propertyName);
    errors.push(error);

    // A false condition of @ValidateIf or @IsOptional skips every rule of the property.
    const conditionsHold = metadatas.every(
      metadata =>
        metadata.type !== ValidationTypes.CONDITIONAL_VALIDATION ||
        (metadata.constraints[0] as Condition)(object, value),
    );
    if (!conditionsHold) return;

    // @IsDefined applies first, whatever the skip options say; then the other rules, in the order they are written;
    // then the nested values.
    const checks: Check[] = [];
    this.#addChecks(metadatas, ValidationTypes.IS_DEFINED, checks);
    const validatesNested = !this.#skips(value);
    if (validatesNested) this.#addChecks(metadatas, ValidationTypes.CUSTOM_VALIDATION, checks);
    this.#run({ object, value, metadatas, checks, validatesNested, error, path }, 0);
  }

  #skips(value: unknown): boolean {
    const { skipUndefinedProperties, skipNullProperties, skipMissingProperties } = this.#options;
    if (value === undefined) return skipUndefinedProperties === true || skipMissingProperties === true;
    if (value === null) return skipNullProperties === true || skipMissingProperties === true;
    return false;
  }

  #addChecks(metadatas: ValidationMetadata[], type: ValidationTypes, checks: Check[]): void {
    for (const metadata of metadatas) if (metadata.type === type) checks.push(...this.#checksOf(metadata, type));
  }

  /**
   * The checks of a rule, under their keys: the name of the rule, else that of its constraint class, else the default
   * key given. The name of a property rule with a constraint class is that of the class.
   */
  #checksOf(metadata: ValidationMetadata, defaultKey: string): Check[] {
    if (metadata.validator) {
      // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- an empty name gives the default too.
      return [{ metadata, validator: metadata.validator, key: metadata.name || defaultKey, async: metadata.async }];
    }
    if (!metadata.constraintCls) return [];
    const ownName = metadata.type === ValidationTypes.OBJECT_VALIDATION ? metadata.name : undefined;
    return this.#storage.getTargetValidatorConstraints(metadata.constraintCls).map(({ target, name, async }) => ({
      metadata,
      validator: target,
      // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- an empty name gives the default too.
      key: ownName || name || defaultKey,
      async,
    }));
  }

  /**
   * Runs the checks of a property from one of them on, and then validates its nested values. With stopAtFirstError
   * the first failure ends the property, and a check that answers with a promise holds the next ones until it settles,
   * so that a later rule, such as a lookup in a database, never runs for a value that an earlier rule rejected.
   */
  #run(run: PropertyRun, from: number): void {
    const { object, value, error } = run;
    const stopAtFirstError = this.#options.stopAtFirstError === true;
    for (const [index, check] of run.checks.entries()) {
      if (index < from) continue;
      if (stopAtFirstError && hasConstraints(error)) return;
      const { metadata } = check;
      if (metadata.validateIf && !metadata.validateIf(object, value)) continue;
      const pending = this.#check(object, value, check, error, run.path.scope);
      if (pending !== undefined && stopAtFirstError) {
        this.#defer(
          pending.then(() => {
            this.#run(run, index + 1);
          }),
          run.path.scope,
        );
        return;
      }
    }
    if (!run.validatesNested) return;
    const nested = run.metadatas.filter(
      metadata =>
        metadata.type === ValidationTypes.NESTED_VALIDATION &&
        (!metadata.validateIf || metadata.validateIf(object, value)),
    );
    // With `each`, a record is iterated as a Map is; without it, it is an object to validate, and to reject.
    const records = nested.some(metadata => metadata.each);
    this.#validateNested(object, value, nested, error, run.path, records);
  }

  /**
   * Runs the object rules of an object once its properties have been validated: at once when they started no work,
   * otherwise once that work, and the work nested under it, has settled, as work of the enclosing scope.
   */
  #validateWhole(object: object, checks: readonly Check[], errors: ValidationError[], scope: Scope): void {
    const start = (): void => {
      // After a validator threw, the validation rejects, and the object rules would run for nothing.
      if (this.#failure !== undefined) return;
      const failed = new Set(errors.filter(hasFailure).map(error => error.property));
      const objectError = this.#propertyError(object, object, '');
      errors.push(objectError);
      this.#runObjectRules({ object, checks, errors, objectError, failed, scope: scope.parent }, 0);
    };
    if (scope.pending.length === 0) start();
    else this.#defer(settleScope(scope).then(start), scope.parent);
  }

  /**
   * Runs the object rules of an object from one of them on. A rule runs when the properties it reads have not failed;
   * it reports on the object, or on the property that its `property` option names. With stopAtFirstError, a rule is
   * skipped when the error it reports into already failed, and one that answers with a promise holds the next ones.
   */
  #runObjectRules(run: ObjectRun, from: number): void {
    const stopAtFirstError = this.#options.stopAtFirstError === true;
    for (const [index, check] of run.checks.entries()) {
      if (index < from || readsFailure(run, check.metadata)) continue;
      const error = this.#objectRuleError(run, check.metadata);
      if (stopAtFirstError && hasConstraints(error)) continue;
      const pending = this.#check(run.object, run.object, check, error, run.scope);
      if (pending !== undefined && stopAtFirstError) {
        this.#defer(
          pending.then(() => {
            this.#runObjectRules(run, index + 1);
          }),
          run.scope,
        );
        return;
      }
    }
  }

  /** The error that an object rule reports into: the one of its `property`, made when the property has none. */
  #objectRuleError(run: ObjectRun, metadata: ValidationMetadata): ValidationError {
    const property = metadata.errorProperty;
    if (property === undefined) return run.objectError;
    let error = run.errors.find(candidate => candidate !== run.objectError && candidate.property === property);
    if (error === undefined) {
      error = this.#propertyError(run.object, (run.object as Record<string, unknown>)[property], property);
      run.errors.push(error);
    }
    return error;
  }

  /**
   * Runs a validator on a value, or on each item of a collection or a record for a rule with `each`, and records a
   * failure under its key. A constraint class is resolved through the container only here, so that the container is not
   * asked for the rules that are skipped. Returns the promise of the outcome of a validator that answers with one,
   * which joins the scope given.
   */
  #check(
    object: object,
    value: unknown,
    check: Check,
    error: ValidationError,
    scope: Scope | undefined,
  ): Promise<void> | undefined {
    const { metadata, validator, key, async } = check;
    if (async && this.#sync) return undefined;

    const instance = typeof validator === 'function' ? getFromContainer(validator) : validator;
    const args = this.#argumentsOf(
      object,
      value,
      metadata.errorProperty ?? metadata.propertyName,
      metadata.constraints,
    );
    const items = metadata.each ? itemsOf(value) : undefined;
    let outcome: boolean | PromiseLike<boolean>;
    if (items === undefined) {
      outcome = instance.validate(value, args);
    } else {
      const results = items.map(item => instance.validate(item, args));
      outcome = results.some(isPromise)
        ? Promise.all(results.map(result => Promise.resolve(result))).then(valid => valid.every(Boolean))
        : results.every(Boolean);
    }

    const fail = (): void => {
      this.#fail(error, key, metadata, args, () => {
        if (typeof instance.defaultMessage === 'function') return instance.defaultMessage(args);
        return metadata.type === ValidationTypes.OBJECT_VALIDATION ? `$target does not satisfy ${key}` : '';
      });
    };
    if (!isPromise(outcome)) {
      if (!outcome) fail();
      return undefined;
    }
    if (this.#sync) {
      // The promise is dropped: a rejection of it must not crash the process once this error is thrown.
      void Promise.resolve(outcome).catch(() => undefined);
      const place = metadata.propertyName === '' ? args.targetName : `${args.targetName}.${metadata.propertyName}`;
      throw new Error(
        `The ${key} validator of ${place} returned a promise in validateSync. ` +
          'Declare it with async: true, so that validateSync skips it, or use validate().',
      );
    }
    const settled = Promise.resolve(outcome).then(valid => {
      if (!valid) fail();
    });
    this.#defer(settled, scope);
    return settled;
  }

  #validateNested(
    object: object,
    value: unknown,
    metadatas: ValidationMetadata[],
    error: ValidationError,
    path: Path,
    records: boolean,
  ): void {
    if (metadatas.length === 0 || value === undefined) return;

    if (typeof value !== 'object' || value === null) {
      // A primitive cannot hold rules: each @ValidateNested reports it.
      for (const metadata of metadatas) {
        if (this.#options.stopAtFirstError && hasConstraints(error)) return;
        const args = this.#argumentsOf(object, value, metadata.propertyName, metadata.constraints);
        this.#fail(error, metadata.type, metadata, args, () => nestedValidationMessage(metadata));
      }
      return;
    }

    // A value whose validation is in progress further up closes a cycle: its errors are reported there.
    if ((this.#options.stopAtFirstError && hasConstraints(error)) || isInPath(path, value)) return;

    const children = (error.children ??= []);
    // The items of an array or a Set are named by their position, those of a Map and of a record by their key. The
    // items of a collection are validated as objects, never as records.
    const entries = entriesOf(value, records);
    if (entries === undefined) {
      this.#validateObject(value, children, path);
      return;
    }
    const collectionPath = this.#enter(value, path);
    for (const [key, item] of entries) {
      // The error of an item points to the collection, while the messages, like the validateIf conditions that
      // admitted the rules, get the object that holds the property.
      const itemError = this.#propertyError(value, item, String(key));
      children.push(itemError);
      if (!this.#skips(item)) this.#validateNested(object, item, metadatas, itemError, collectionPath, false);
    }
  }

  #argumentsOf(object: object, value: unknown, property: string, constraints: unknown[]): ValidationArguments {
    return { targetName: classOf(object)?.name ?? '', property, object, value, constraints, root: this.#root };
  }

  /** Records a failure under its key, with its message and the context of its rule. */
  #fail(
    error: ValidationError,
    key: string,
    metadata: ValidationMetadata | undefined,
    args: ValidationArguments,
    defaultMessage: () => string,
  ): void {
    (error.constraints ??= {})[key] = failureMessage(this.#options, key, metadata, args, defaultMessage);
    const context = metadata?.context;
    if (context !== undefined) {
      const contexts = (error.contexts ??= {});
      const previous = contexts[key];
      // Two failures under one key merge their contexts when both are plain objects; any other value is kept as it is.
      contexts[key] = isRecord(previous) && isRecord(context) ? { ...previous, ...context } : context;
    }
  }

  #propertyError(object: object, value: unknown, property: string): ValidationError {
    const error = new ValidationError();
    if (this.#exposeTarget) error.target = object;
    if (this.#exposeValue) error.value = value;
    error.property = property;
    error.children = [];
    error.constraints = {};
    return error;
  }

  #unknownValueError(value: unknown): ValidationError {
    const error = new ValidationError();
    const object = typeof value === 'object' && value !== null ? value : undefined;
    if (this.#exposeTarget && object !== undefined) error.target = object;
    error.children = [];
    const args: ValidationArguments = {
      targetName: '',
      property: '',
      object: object ?? {},
      value,
      constraints: [],
      root: this.#root,
    };
    this.#fail(error, 'unknownValue', undefined, args, () => DEFAULT_MESSAGES.unknownValue);
    return error;
  }
}
