/** The parts of one depth that are ready to run, the first to be ready first. */
interface Queue {
  readonly parts: (() => void)[];
  /** The index of the next part to run. */
  next: number;
}

/** How many promises of the application may be on their way for the parts of a validation to go on. */
const MOST_AWAITED = 1_000;

/**
 * Runs the parts of a validation that waited for promises, one at a time, the deepest first. A value whose promises give
 * new objects without end, such as the relations of an entity that load again at each access, thus gets to the
 * `maxDepth` option soon. In the order in which the promises settle, the validation would first take every way through
 * it, some more at each level, and fill the memory.
 *
 * The promises of real work, such as the queries of the relations, settle after the parts that are ready. While many of
 * them are on their way the parts wait, so that those which they lead to, deeper, go first.
 */
export class Turns {
  /** The queue of each depth. */
  readonly #queues: Queue[] = [];
  #isRunning = false;
  /** How many promises of the application are on their way. */
  #awaited = 0;

  /** Counts a promise of the application until it settles, which it does without the parts of the validation. */
  await(promise: Promise<unknown>): void {
    const settle = (): void => {
      this.#awaited--;
      if (!this.#isRunning) void this.#runAll();
    };
    this.#awaited++;
    void promise.then(settle, settle);
  }

  /**
   * Runs a part when its turn comes.
   *
   * @param depth - How deep the part is in the value.
   * @param part - What to run. It returns the promise of the work that it started, if any.
   * @returns The promise of the end of the part, and of that work.
   */
  take(depth: number, part: () => Promise<void> | undefined): Promise<void> {
    return new Promise((resolve, reject) => {
      while (this.#queues.length <= depth) this.#queues.push({ parts: [], next: 0 });
      this.#queues[depth]?.parts.push(() => {
        try {
          resolve(part());
        } catch (error) {
          // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- What the part throws, as it is.
          reject(error);
        }
      });
      if (!this.#isRunning) void this.#runAll();
    });
  }

  async #runAll(): Promise<void> {
    this.#isRunning = true;
    for (let part = this.#next(); part !== undefined; part = this.#next()) {
      part();
      // The promises that the part met may have settled already: what waits for them is deeper, and goes first.
      await Promise.resolve();
    }
    this.#isRunning = false;
  }

  /** Takes the next part to run out of the deepest queue that has one, unless the parts wait. */
  #next(): (() => void) | undefined {
    if (this.#awaited >= MOST_AWAITED) return undefined;
    for (let queue = this.#queues.at(-1); queue !== undefined; queue = this.#queues.at(-1)) {
      const part = queue.parts[queue.next++];
      if (part !== undefined) return part;
      this.#queues.pop();
    }
    return undefined;
  }
}
