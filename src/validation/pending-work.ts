import { Turns } from './turns.js';
import type { Path } from './validation-path.js';

/**
 * The work deferred while an object with rules of `@ValidateObject()` is validated: the async validators of its
 * properties and of the values nested in it. The object rules run once it has settled.
 */
export interface Scope {
  /** The deferred work, which more work can join while it runs. */
  readonly pending: Promise<void>[];
  /** The scope of the nearest object above with object rules, which waits for this one. */
  readonly parent: Scope | undefined;
}

/** Waits for the work of a list, including the work that joins it while it runs. */
async function settle(pending: Promise<void>[]): Promise<void> {
  while (pending.length > 0) await Promise.all(pending.splice(0));
}

/** Waits for the work of a scope, including the work that joins it while it runs. */
export async function settleScope(scope: Scope): Promise<void> {
  await settle(scope.pending);
}

/**
 * The work that a validation waits for: its async validators, and the values of its `@ValidatePromise()` properties.
 */
export class PendingWork {
  readonly #pending: Promise<void>[] = [];
  readonly #turns = new Turns();
  /** The first error thrown by the work. */
  #failure: { readonly reason: unknown } | undefined;

  /** Whether work is pending, for which settled waits. */
  get isPending(): boolean {
    return this.#pending.length > 0;
  }

  /**
   * Whether some work threw: the validation rejects whatever the rest finds. It still waits for the promises that the
   * values hold, so that none rejects unhandled, but runs no rule and loads nothing more.
   */
  get hasFailed(): boolean {
    return this.#failure !== undefined;
  }

  /** Ends the validation with an error, which settled throws. */
  fail(reason: unknown): void {
    this.#failure ??= { reason };
  }

  /** Defers the outcome of a validator, which the validation and the object rules of the scope given wait for. */
  defer(outcome: Promise<void>, scope: Scope | undefined): void {
    this.#turns.await(outcome);
    this.#keep(outcome, scope);
  }

  #keep(work: Promise<void>, scope: Scope | undefined): void {
    // The rejection is kept for settled, so that work nobody waits for, after a validator threw, is never unhandled.
    const caught = work.catch((reason: unknown) => {
      this.fail(reason);
    });
    this.#pending.push(caught);
    scope?.pending.push(caught);
  }

  /** Goes on with the validation of a value that is a promise once it resolves. */
  goOnWith(value: PromiseLike<unknown>, path: Path, part: (value: unknown) => undefined): void {
    const promise = Promise.resolve(value);
    void this.goOn(promise, path, part);
    this.#turns.await(promise);
  }

  /**
   * Goes on with the validation of a value that waited for other work, as work that the validation waits for.
   *
   * @param promise - What the value waited for.
   * @param path - Where the value is.
   * @param part - What to do with what the promise resolves to.
   * @returns The promise of the end of the part.
   */
  goOn<T>(promise: Promise<T>, { depth, scope }: Path, part: (value: T) => Promise<void> | undefined): Promise<void> {
    const work = promise.then(value => this.#turns.take(depth, () => part(value)));
    this.#keep(work, scope);
    return work;
  }

  /**
   * Waits for the pending work, including the work it starts, and then throws the first error that it threw.
   */
  async settled(): Promise<void> {
    await settle(this.#pending);
    if (this.#failure) throw this.#failure.reason;
  }
}
