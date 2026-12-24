import {
  AnyOf,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsTuple,
  ValidateBy,
  ValidateEach,
  ValidateNested,
  ValidatePromise,
  ValidationDepthExceededError,
  validate,
  validateSync,
} from '../../src';
import { failuresOf } from '../fixtures/failures';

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
  });

  it('counts a collection of primitives and a record whose values it validates too, and no other collection', () => {
    class Labels {
      @IsString({ each: true }) names: unknown = ['a'];
    }
    class Notes {
      @IsString({ each: 'record' }) byLanguage: unknown = { en: 'a' };
    }
    class Matrix {
      @IsArray() rows: unknown = [[1], [2]];
    }

    for (const object of [new Labels(), new Notes()]) {
      expect(validateSync(object, { maxDepth: 2 })).toEqual([]);
      expect(thrownBy(() => validateSync(object, { maxDepth: 1 }))).toBeInstanceOf(ValidationDepthExceededError);
    }
    expect(validateSync(new Matrix(), { maxDepth: 1 })).toEqual([]);
  });

  it('refuses a body of deeply nested arrays at the first one inside another, without walking the rest', () => {
    class Body {
      @ValidateNested({ each: true })
      items: unknown = JSON.parse('['.repeat(100_000) + ']'.repeat(100_000)) as unknown;
    }
    const [items] = validateSync(new Body());

    expect(items?.constraints).toBeUndefined();
    expect(items?.children?.map(error => [error.property, error.constraints, error.children])).toEqual([
      ['0', { nestedValidation: 'items[0] must be an object' }, []],
    ]);
  });

  it('refuses them in the rules made of others too, which look only as deep as they are written', () => {
    class Body {
      @ValidateEach([ValidateNested({ each: true })]) lists: unknown;
      @IsTuple([IsTuple([IsInt()])]) pair: unknown;
      @AnyOf([IsInt({ each: true }), ValidateEach([IsInt({ each: true })])]) either: unknown;
    }
    const nested = JSON.parse('['.repeat(100_000) + ']'.repeat(100_000)) as unknown;
    const body = Object.assign(new Body(), { lists: nested, pair: nested, either: nested });

    expect(failuresOf(validateSync(body))).toEqual(['lists.0.0: nestedValidation', 'pair.0.0: isInt', 'either: anyOf']);
  });

  it('stops a long chain of nested objects before the stack overflows', () => {
    expect(thrownBy(() => validateSync(chain(100_000)))).toBeInstanceOf(ValidationDepthExceededError);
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

  describe.each<[string, number, <T>(value: T) => Promise<T>]>([
    ['at once', 1_000, value => Promise.resolve(value)],
    ['after some work', 8_000, value => new Promise(resolve => setImmediate(() => resolve(value)))],
  ])('with relations that load new objects at each access, and promises that settle %s', (_when, most, answer) => {
    // Every way through 28 levels, which are 14 arrays of two objects inside each other, takes 16,383 reads.
    const options = { stopAtFirstError: true, maxDepth: 28 };
    let reads = 0;
    /** Two new objects, until so many reads that the validation takes every way through them. */
    function load<T>(cls: new () => T): T[] {
      if (++reads > most) throw new Error('The validation reads the relations without end.');
      return [new cls(), new cls()];
    }

    class Person {
      @ValidatePromise()
      @ValidateNested({ each: true })
      get friends(): Promise<Person[]> {
        return answer(load(Person));
      }
    }

    class Folder {
      @ValidateBy({ name: 'exists', async: true, validator: { validate: () => answer(true) } })
      @ValidateNested({ each: true })
      get folders(): Folder[] {
        return load(Folder);
      }
    }

    class Task {
      @AnyOf([
        ValidateBy({ name: 'isKnown', async: true, validator: { validate: () => answer(false) } }),
        ValidateNested({ each: true }),
      ])
      get tasks(): Task[] {
        return load(Task);
      }
    }

    beforeEach(() => (reads = 0));

    it.each([
      ['the values of promises', Person],
      ['the objects that wait for an async rule with stopAtFirstError', Folder],
      ['the alternatives that wait for one before them', Task],
    ])(
      'gets to the limit through %s',
      async (_what, cls) => {
        await expect(validate(new cls(), options)).rejects.toBeInstanceOf(ValidationDepthExceededError);
      },
      // A slow computer needs more than the 5 seconds that Jest gives a test.
      30_000,
    );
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
