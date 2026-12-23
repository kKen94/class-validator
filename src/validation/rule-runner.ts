import { ValidationTypes } from '../constants/validation-types.constant.js';
import type { ValidationArguments } from '../interfaces/validation-arguments.interface.js';
import type { ValidationCondition } from '../interfaces/validation-options.interface.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import { ALLOW_IF } from '../metadata/condition-entries.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import { isPromise } from '../utils/index.js';
import { namesOf } from './client-names.js';
import { getFromContainer } from './container.js';
import { DEFAULT_MESSAGES, failureMessage } from './failure-messages.js';
import type { PendingWork, Scope } from './pending-work.js';
import { addFailure, type Run } from './validation-run.js';
import type { Check } from './value-rules.js';

/**
 * Drops a promise that nothing waits for: a rejection of it must not crash the process once the mistake is thrown.
 */
function dropPromise(promise: PromiseLike<unknown>): void {
  void Promise.resolve(promise).catch(() => undefined);
}

/**
 * Calls the functions of the rules of one validation: their conditions, their validators and their messages. It records
 * what fails on the runs of the values.
 */
export class RuleRunner {
  /** The object given to the validation, which every rule receives as `root`. */
  root: object = {};
  readonly #options: ValidatorOptions;
  /** Set for validateSync, which skips async validators. */
  readonly #sync: boolean;
  readonly #work: PendingWork;

  constructor(options: ValidatorOptions, sync: boolean, work: PendingWork) {
    this.#options = options;
    this.#sync = sync;
    this.#work = work;
  }

  /** What the functions of a rule receive about a value. */
  argumentsOf(run: Run, constraints: unknown[]): ValidationArguments {
    const { targetName, object, property, key, value } = run;
    return { targetName, property, key, object, value, constraints, root: this.root, context: this.#options.context };
  }

  /** Whether a condition of a value holds: a rule of `@IsOptional()`, `@ValidateIf()`, `@AllowIf()` or the others. */
  holds(run: Run, metadata: ValidationMetadata): boolean {
    const decorator = metadata.name === ALLOW_IF ? '@AllowIf()' : '@ValidateIf()';
    return this.#ask(run, metadata, metadata.constraints[0] as ValidationCondition, decorator);
  }

  /** Whether the `validateIf` option of a rule lets the rule apply to a value. */
  applies(run: Run, metadata: ValidationMetadata): boolean {
    if (metadata.validateIf === undefined) return true;
    if (run.left !== undefined) return !run.left.has(metadata);
    return this.#ask(run, metadata, metadata.validateIf, 'the validateIf option');
  }

  #ask(run: Run, metadata: ValidationMetadata, condition: ValidationCondition, source: string): boolean {
    const answer: unknown = condition(run.object, run.value, this.argumentsOf(run, metadata.constraints));
    if (!isPromise(answer)) return Boolean(answer);
    // A promise is true whatever it resolves to: an async condition would let every value through, or every sender.
    dropPromise(answer);
    throw new TypeError(
      `The condition of ${source} on ${run.targetName}.${run.property} returned a promise: it must return a boolean.`,
    );
  }

  /**
   * Runs a validator, and records a failure on a run under its key. A constraint class is resolved through the
   * container only here, so that the container is not asked for the rules that are skipped. Returns the promise of the
   * outcome of a validator that answers with one, which joins the scope given.
   *
   * @param run - The run that receives the failure.
   * @param args - What the validator receives, the value it checks included.
   */
  check(run: Run, check: Check, args: ValidationArguments, scope: Scope | undefined): Promise<void> | undefined {
    if (check.async && this.#sync) return undefined;
    const { validator } = check;
    const instance = typeof validator === 'function' ? getFromContainer(validator) : validator;
    const outcome = instance.validate(args.value, args);
    if (!isPromise(outcome)) {
      if (!outcome) this.#failCheck(run, check, args, instance);
      return undefined;
    }
    if (this.#sync) this.#rejectPromise(outcome, check, args);
    const settled = Promise.resolve(outcome).then(isValid => {
      if (!isValid) this.#failCheck(run, check, args, instance);
    });
    this.#work.defer(settled, scope);
    return settled;
  }

  /**
   * Records a failure that the validation finds without a validator.
   *
   * @param key - The key of the failure in the constraints of the error, which is that of its default message.
   * @param metadata - The rule of `@ValidateNested()` that failed, which may have a message of its own.
   */
  report(run: Run, key: keyof typeof DEFAULT_MESSAGES, metadata?: ValidationMetadata): void {
    this.#fail(run, key, metadata, this.argumentsOf(run, []), () => DEFAULT_MESSAGES[key]);
  }

  #fail(
    run: Run,
    key: string,
    metadata: ValidationMetadata | undefined,
    args: ValidationArguments,
    defaultMessage: () => string,
  ): void {
    const names = namesOf(this.#options, run);
    const message = failureMessage(this.#options, key, metadata, args, names, defaultMessage);
    addFailure(run, { key, message, context: metadata?.context, constraints: args.constraints });
  }

  #failCheck(
    run: Run,
    { metadata, key }: Check,
    args: ValidationArguments,
    validator: ValidatorConstraintInterface,
  ): void {
    this.#fail(run, key, metadata, args, () => {
      if (typeof validator.defaultMessage === 'function') return validator.defaultMessage(args);
      return metadata.type === ValidationTypes.OBJECT_VALIDATION ? `$target does not satisfy ${key}` : '';
    });
  }

  #rejectPromise(outcome: PromiseLike<boolean>, { metadata, key }: Check, args: ValidationArguments): never {
    dropPromise(outcome);
    const isObjectRule = metadata.type === ValidationTypes.OBJECT_VALIDATION;
    const place = isObjectRule ? args.targetName : `${args.targetName}.${args.property}`;
    throw new Error(
      `The ${key} validator of ${place} returned a promise in validateSync. ` +
        'Declare it with async: true, so that validateSync skips it, or use validate().',
    );
  }
}
