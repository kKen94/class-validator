import {
  IsOptional,
  IsString,
  ValidateNested,
  ValidatePromise,
  ValidationDepthExceededError,
  validate,
  validateSync,
} from '../../src';

class Level {
  @IsOptional()
  @ValidateNested()
  next?: Level;
}

/** A chain of objects nested in each other, the given number of levels deep. */
function chain(levels: number): Level {
  const root = new Level();
  let last = root;
  for (let level = 1; level < levels; level++) last = last.next = new Level();
  return root;
}

/** The error that validateSync throws, if any. */
function thrownBy(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('the maxDepth option', () => {
  it('walks 64 levels of nesting by default, the object given to the validation included', async () => {
    expect(validateSync(chain(64))).toEqual([]);
    expect(await validate(chain(64))).toEqual([]);
  });

  it('throws a ValidationDepthExceededError past 64 levels, which names the limit only', async () => {
    const error = thrownBy(() => validateSync(chain(65)));

    expect(error).toBeInstanceOf(ValidationDepthExceededError);
    expect(error).toBeInstanceOf(RangeError);
    expect(error).toMatchObject({
      name: 'ValidationDepthExceededError',
      maxDepth: 64,
      message: 'The value is nested more than 64 levels deep, the limit of the maxDepth option.',
    });
    await expect(validate(chain(65))).rejects.toBeInstanceOf(ValidationDepthExceededError);
  });

  it('takes another limit, and Infinity for none', () => {
    expect(validateSync(chain(3), { maxDepth: 3 })).toEqual([]);
    expect(thrownBy(() => validateSync(chain(4), { maxDepth: 3 }))).toMatchObject({ maxDepth: 3 });
    expect(thrownBy(() => validateSync(chain(2), { maxDepth: 1 }))).toBeInstanceOf(ValidationDepthExceededError);
    expect(thrownBy(() => validateSync(chain(100)))).toBeInstanceOf(ValidationDepthExceededError);
    expect(validateSync(chain(100), { maxDepth: Infinity })).toEqual([]);
  });

  it('counts each array, Set and Map whose items it validates as a level', () => {
    class Tree {
      @IsString()
      name = 'x';

      @ValidateNested({ each: true })
      children: unknown[] | Set<unknown> | Map<string, unknown> = [];
    }
    const tree = (children: Tree['children']): Tree => Object.assign(new Tree(), { children });

    // The root, its array of children, a child and the array of its children: four levels.
    expect(validateSync(tree([tree([])]), { maxDepth: 4 })).toEqual([]);
    expect(validateSync(tree(new Set([tree(new Map())])), { maxDepth: 4 })).toEqual([]);
    expect(thrownBy(() => validateSync(tree([tree([])]), { maxDepth: 3 }))).toBeInstanceOf(
      ValidationDepthExceededError,
    );
    expect(thrownBy(() => validateSync(tree(new Map([['a', tree(new Set())]])), { maxDepth: 3 }))).toBeInstanceOf(
      ValidationDepthExceededError,
    );
    // Arrays nested in arrays are levels too, with or without rules for their items.
    expect(thrownBy(() => validateSync(tree([[[[]]]]), { maxDepth: 4 }))).toBeInstanceOf(ValidationDepthExceededError);
    expect(validateSync(tree([[[]]]), { maxDepth: 4 })).toEqual([]);
  });

  it('stops a body of deeply nested arrays before the stack overflows', () => {
    class Body {
      @ValidateNested({ each: true })
      items: unknown = JSON.parse('['.repeat(100_000) + ']'.repeat(100_000)) as unknown;
    }

    expect(thrownBy(() => validateSync(new Body()))).toBeInstanceOf(ValidationDepthExceededError);
  });

  it('rejects the validation when the value of a promise goes past the limit', async () => {
    class Holder {
      @ValidatePromise()
      @ValidateNested()
      level = Promise.resolve(chain(3));
    }

    expect(await validate(new Holder(), { maxDepth: 4 })).toEqual([]);
    await expect(validate(new Holder(), { maxDepth: 3 })).rejects.toBeInstanceOf(ValidationDepthExceededError);
  });

  it.each([0, -1, 1.5, Number.NaN, -Infinity, '3' as unknown as number])(
    'refuses %p as a limit with a RangeError',
    async maxDepth => {
      const error = thrownBy(() => validateSync(chain(1), { maxDepth }));

      expect(error).toBeInstanceOf(RangeError);
      expect(error).not.toBeInstanceOf(ValidationDepthExceededError);
      expect((error as Error).message).toBe(
        `The maxDepth option must be a positive integer or Infinity, not ${String(maxDepth)}.`,
      );
      await expect(validate(chain(1), { maxDepth })).rejects.toThrow(RangeError);
    },
  );
});
