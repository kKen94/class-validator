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
  /** The first error thrown by the work. */
  #failure: { readonly reason: unknown } | undefined;

  /** Whether work is pending, for which settled waits. */
  get isPending(): boolean {
    return this.#pending.length > 0;
  }

  /** Whether some work threw, so that the validation will reject whatever the rest finds. */
  get hasThrown(): boolean {
    return this.#failure !== undefined;
  }

  /** Defers work that the validation waits for, and that the object rules of the scope given wait for. */
  defer(work: Promise<void>, scope: Scope | undefined): void {
    // The rejection is kept for settled, so that work nobody waits for, after a validator threw, is never unhandled.
    const caught = work.catch((reason: unknown) => {
      this.#failure ??= { reason };
    });
    this.#pending.push(caught);
    scope?.pending.push(caught);
  }

  /**
   * Waits for the pending work, including the work it starts, and then throws the first error that it threw.
   */
  async settled(): Promise<void> {
    await settle(this.#pending);
    if (this.#failure) throw this.#failure.reason;
  }
}
