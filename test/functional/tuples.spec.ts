import {
  Allow,
  AnyOf,
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNullable,
  IsNumber,
  IsOptional,
  IsString,
  IsTuple,
  IsUndefinable,
  MaxLength,
  Min,
  ValidateBy,
  ValidateEach,
  ValidateNested,
  ValidateObject,
  ValidatePromise,
  ValidationDepthExceededError,
  validate,
  validateSync,
} from '../../src';
import type { RuleDecorator, ValidatorOptions } from '../../src';
import { errorsOf, failuresOf, messagesOf } from '../fixtures/failures';

/** The failures of a value of a property with the rules given. */
async function failuresWith(rules: RuleDecorator[], value: unknown, options?: ValidatorOptions): Promise<string[]> {
  class Holder {
    value = value;
  }
  for (const rule of rules) rule(Holder.prototype, 'value');
  return failuresOf(await errorsOf(() => new Holder(), options));
}

class Cell {
  @IsInt() n: unknown;
  constructor(n: unknown) {
    this.n = n;
  }
}

describe('@IsTuple()', () => {
  it('gives each position its rules', async () => {
    class Track {
      @IsTuple([IsLatitude(), IsLongitude(), [IsOptional(), IsNumber()]]) start: unknown = [45, 200];
      @IsTuple([IsLatitude(), IsLongitude(), [IsOptional(), IsNumber()]]) end: unknown = [45, 9, 120];
    }
    const errors = await errorsOf(() => new Track());

    expect(failuresOf(errors)).toEqual(['start.1: isLongitude']);
    expect(messagesOf(errors)).toEqual(['start[1] must be a longitude string or number']);
  });

  it('refuses a value that is no array, and an array with more items than positions', async () => {
    const pair = [IsTuple([IsInt(), IsInt()])];

    for (const value of [undefined, null, 'ab', 12, { 0: 1, 1: 2, length: 2 }, new Set([1, 2]), new Map(), [1, 2, 3]]) {
      expect(await failuresWith(pair, value)).toEqual(['value: isTuple']);
    }
    class Track {
      @IsTuple([IsInt(), IsInt()]) start: unknown = 'x';
      @IsTuple([IsInt(), IsInt()], { message: 'no pair' }) end: unknown = 'x';
    }
    const errors = await errorsOf(() => new Track(), { validationError: { constraintValues: true } });
    expect(messagesOf(errors)).toEqual(['start must be an array of at most 2 elements', 'no pair']);
    expect(errors[0]?.constraintValues).toEqual({ isTuple: [2] });
  });

  it('does not look at the items of an array that is too long', () => {
    const seen: unknown[] = [];
    const record = ValidateBy({ name: 'record', validator: { validate: value => (seen.push(value), true) } });
    class Holder {
      @IsTuple([record]) value: unknown = ['a', 'b'];
    }

    expect(failuresOf(validateSync(new Holder()))).toEqual(['value: isTuple']);
    expect(seen).toEqual([]);
  });

  it('validates a missing item as undefined, so that a position with a condition may be left out', async () => {
    const tuple = [IsTuple([IsInt(), [IsOptional(), IsString()], [IsUndefinable(), IsInt()]])];

    expect(await failuresWith(tuple, [1])).toEqual([]);
    expect(await failuresWith(tuple, [1, null])).toEqual([]);
    expect(await failuresWith(tuple, [1, null, null])).toEqual(['value.2: isInt']);
    expect(await failuresWith(tuple, [])).toEqual(['value.0: isInt']);
    // A hole is an item that is missing.
    expect(await failuresWith(tuple, Array(3))).toEqual(['value.0: isInt']);
  });

  it('reports each item under its position, with the array as its target', () => {
    class Holder {
      @IsTuple([IsInt(), ValidateNested(), Allow()]) value: unknown = ['x', new Cell('y'), 'z'];
    }
    const holder = new Holder();
    const [error] = validateSync(holder, { validationError: { target: true } });

    expect(error).toMatchObject({ property: 'value', value: holder.value, target: holder });
    expect(error?.children).toMatchObject([
      { property: '0', value: 'x', target: holder.value, constraints: { isInt: 'value[0] must be an integer number' } },
      { property: '1', children: [{ property: 'n', constraints: { isInt: 'n must be an integer number' } }] },
    ]);
  });

  it('is about each item of the property with each', async () => {
    class Track {
      @IsTuple([IsInt(), IsInt()], { each: true }) points: unknown = [[1, 2], [1, 'x'], [], [1, 2, 3], 'x'];
      @IsTuple([IsInt(), IsInt()], { each: 'record' }) named: unknown = { start: [1, 2], end: [null, 2] };
    }
    const errors = await errorsOf(() => new Track());

    expect(messagesOf(errors)).toEqual([
      'points[1][1] must be an integer number',
      'points[2][0] must be an integer number',
      'points[2][1] must be an integer number',
      'points[3] must be an array of at most 2 elements',
      'points[4] must be an array of at most 2 elements',
      'named.end[0] must be an integer number',
    ]);
  });

  it('runs with the other rules of the property, and gives one error to each item', async () => {
    const rules = [ArrayNotEmpty(), IsTuple([IsNumber(), IsNumber()]), Min(0, { each: true })];

    expect(await failuresWith(rules, [1, 2])).toEqual([]);
    expect(await failuresWith(rules, ['x', -2])).toEqual(['value.0: isNumber', 'value.0: min', 'value.1: min']);
    expect(await failuresWith(rules, [])).toEqual(['value: arrayNotEmpty', 'value.0: isNumber', 'value.1: isNumber']);
    expect(await failuresWith(rules, [], { stopAtFirstError: true })).toEqual(['value: arrayNotEmpty']);
    // The first of the rules, as they are written, whose shape the items need.
    const shapeFirst = [IsTuple([IsInt()]), ArrayNotEmpty()];
    expect(await failuresWith(shapeFirst, 'x', { stopAtFirstError: true })).toEqual(['value: isTuple']);
  });

  it('holds its items until the rules of the value have passed, with stopAtFirstError', async () => {
    const calls: unknown[] = [];
    const record = (): RuleDecorator =>
      ValidateBy({ name: 'record', validator: { validate: value => (calls.push(value), false) } });
    const isPair = { validate: (value: unknown) => Promise.resolve(Array.isArray(value) && value.length === 2) };
    class Holder {
      @IsTuple([record(), [IsOptional(), record()]])
      @ValidateBy({ name: 'slow', async: true, validator: isPair })
      value: unknown;
      constructor(value: unknown) {
        this.value = value;
      }
    }

    expect(failuresOf(await validate(new Holder(['a']), { stopAtFirstError: true }))).toEqual(['value: slow']);
    expect(calls).toEqual([]);
    expect(failuresOf(await validate(new Holder(['a', 'b']), { stopAtFirstError: true }))).toEqual([
      'value.0: record',
      'value.1: record',
    ]);
  });

  it('applies with its validateIf option, asked once, and with its groups, those of the rules inside', async () => {
    const asked: unknown[] = [];
    const validateIf = (_object: object, value: unknown): boolean => (asked.push(value), Array.isArray(value));
    const tuple = [IsTuple([IsInt()], { validateIf })];

    expect(await failuresWith(tuple, 'x')).toEqual([]);
    expect(await failuresWith(tuple, ['x'])).toEqual(['value.0: isInt']);
    // Once for each validation: with validateSync, and then with validate.
    expect(asked).toEqual(['x', 'x', ['x'], ['x']]);

    const grouped = [IsTuple([ValidateNested()], { groups: ['create'] })];
    expect(await failuresWith(grouped, [], { groups: ['create'] })).toEqual(['value.0: nestedValidation']);
    expect(await failuresWith(grouped, [], { groups: ['update'] })).toEqual([]);
    const deeper = [IsTuple([AnyOf([ValidateNested()])], { groups: ['create'] })];
    expect(await failuresWith(deeper, [], { groups: ['create'] })).toEqual(['value.0: anyOf']);
  });

  it('holds tuples in its positions, unions and lists', async () => {
    const rules = [
      IsTuple([IsTuple([IsInt(), IsString()]), AnyOf([IsInt(), [IsArray(), IsInt({ each: true })]]), IsArray()]),
    ];

    expect(await failuresWith(rules, [[1, 'a'], [1], []])).toEqual([]);
    expect(await failuresWith(rules, [[1, 2], [1, 'x'], 3])).toEqual([
      'value.0.1: isString',
      'value.1.1: isInt',
      'value.2: isArray',
    ]);
  });

  it('is a level of the maxDepth option, and stops after maxErrors failures', () => {
    const calls: unknown[] = [];
    const refuse = (): RuleDecorator =>
      ValidateBy({ name: 'refuse', validator: { validate: value => (calls.push(value), false) } });
    class Holder {
      @IsTuple([refuse(), refuse(), refuse()]) value: unknown = ['a', 'b', 'c'];
      @IsInt() other = 'd';
    }

    expect(() => validateSync(new Holder(), { maxDepth: 1 })).toThrow(ValidationDepthExceededError);
    calls.length = 0;
    expect(failuresOf(validateSync(new Holder(), { maxErrors: 2 }))).toEqual([
      'value.0: refuse',
      'value.1: refuse',
      'other: isInt',
    ]);
    expect(calls).toEqual(['a', 'b']);
  });

  it('leaves an array that holds itself to the place where its validation is in progress', async () => {
    const loop: unknown[] = [1];
    loop.push(loop);

    expect(await failuresWith([IsTuple([IsInt(), IsTuple([IsString(), Allow()])])], loop)).toEqual([]);
  });
});

describe('the rules inside @IsTuple() and @ValidateEach()', () => {
  it('give their message and their context to the errors of the items', async () => {
    const own = { message: '$property is no word', context: { code: 3 } };
    class Holder {
      @IsTuple([IsInt(), IsString(own)]) tuple: unknown = [1, 5];
      @ValidateEach([IsArray(), IsString({ ...own, each: true })]) lists: unknown = [[5]];
    }
    const [tuple, lists] = await errorsOf(() => new Holder());

    expect(tuple?.children?.[0]).toMatchObject({
      property: '1',
      constraints: { isString: 'tuple[1] is no word' },
      contexts: { isString: { code: 3 } },
    });
    expect(lists?.children?.[0]?.children?.[0]).toMatchObject({
      property: '0',
      constraints: { isString: 'lists[0][0] is no word' },
      contexts: { isString: { code: 3 } },
    });
  });
});

describe('@ValidateEach()', () => {
  it('gives each item a list of rules, as each gives it one', async () => {
    const values = [
      undefined,
      null,
      'ab',
      [],
      ['ab', 'abcdef', 7],
      new Set(['abcdef']),
      new Map([['key', 7]]),
      { a: 'ab' },
    ];
    for (const value of values) {
      const listed = await failuresWith([ValidateEach([IsString(), MaxLength(5)])], value);

      expect(listed).toEqual(await failuresWith([IsString({ each: true }), MaxLength(5, { each: true })], value));
    }
    expect(await failuresWith([ValidateEach([IsString(), MaxLength(5)])], ['ab', 'abcdef', 7])).toEqual([
      'value.1: maxLength',
      'value.2: isString',
      'value.2: maxLength',
    ]);
    expect(await failuresWith([ValidateEach(IsString(), { each: 'record' })], { a: 1 })).toEqual(['value.a: isString']);
  });

  it('gives the items of an item the rules with each', async () => {
    class Report {
      @ValidateEach([IsArray(), IsNumber({}, { each: true })]) matrix: unknown = [[1, 2], ['x'], 3];
      @ValidateEach([IsArray(), IsString({ each: true })], { each: 'record' }) headers: unknown = {
        host: ['a'],
        accept: ['a', 'b', 3],
      };
    }

    expect(messagesOf(await errorsOf(() => new Report()))).toEqual([
      'matrix[1][0] must be a number conforming to the specified constraints',
      'matrix[2] must be an array',
      'headers.accept[2] must be a string',
    ]);
  });

  it('validates the objects in a list of lists', async () => {
    const grid = [ValidateEach([IsArray(), ValidateNested({ each: true })])];

    expect(await failuresWith(grid, [[new Cell(1), new Cell('x')], [null], []])).toEqual([
      'value.0.1.n: isInt',
      'value.1.0: nestedValidation',
    ]);
  });

  it('holds another one, for one more level', async () => {
    const cube = [ValidateEach([IsArray(), ValidateEach([IsArray(), IsInt({ each: true })])])];

    expect(await failuresWith(cube, [[[1], ['x']], 5, [6]])).toEqual([
      'value.0.1.0: isInt',
      'value.1: isArray',
      'value.2.0: isArray',
    ]);
  });

  it('takes conditions, which are about the item', async () => {
    const words = [ValidateEach([IsNullable(), IsArray(), IsOptional({ each: true }), IsString({ each: true })])];

    expect(await failuresWith(words, [null, ['a', null, undefined], undefined, [1]])).toEqual([
      'value.2: isArray',
      'value.3.0: isString',
    ]);
  });

  it('needs the collection that each needs, whose failure is never its own', async () => {
    expect(await failuresWith([ValidateEach(Allow())], 'x')).toEqual(['value: isArray']);
    expect(await failuresWith([ValidateEach(IsString())], undefined)).toEqual(['value: isArray']);
    expect(await failuresWith([ValidateEach(IsString(), { each: 'record' })], [])).toEqual(['value: isObject']);
  });

  it('leaves out all that it lists when its validateIf option, asked once, returns false', async () => {
    const asked: unknown[] = [];
    const ifList = (_object: object, value: unknown): boolean => {
      asked.push(value);
      return Array.isArray(value) && value.length > 2;
    };
    const listed = ValidateEach(
      [IsOptional(), IsArray(), ValidateEach([IsNullable(), IsInt()]), IsInt({ each: true })],
      { validateIf: ifList },
    );
    const rules = [listed, IsString({ each: true })];

    // The condition of the list goes with it: the rule that stays checks every item.
    expect(await failuresWith(rules, [null, ['x']])).toEqual(['value.0: isString', 'value.1: isString']);
    expect(await failuresWith([listed], ['x', 'y'])).toEqual([]);
    expect(await failuresWith([listed], undefined)).toEqual([]);
    expect(asked).toHaveLength(6);
    expect(await failuresWith(rules, [null, ['x'], 7])).toEqual([
      'value.1: isString',
      'value.1.0: isInt',
      'value.2: isArray',
      'value.2: isString',
    ]);
  });

  it('asks the validateIf option of a rule inside it about the item', async () => {
    const asked: unknown[] = [];
    const validateIf = (_object: object, value: unknown): boolean => (asked.push(value), value !== 'skip');

    expect(await failuresWith([ValidateEach([IsInt({ validateIf })])], ['skip', 'x'])).toEqual(['value.1: isInt']);
    expect(asked).toEqual(['skip', 'x', 'skip', 'x']);
  });

  it('waits for the items of @ValidatePromise() next to it', async () => {
    class Holder {
      @ValidatePromise({ each: true }) @ValidateEach([IsArray(), IsInt({ each: true })]) lists: unknown = [
        Promise.resolve([1, 'x']),
        [2],
        Promise.resolve(3),
      ];
    }

    expect(failuresOf(await validate(new Holder()))).toEqual(['lists.0.1: isInt', 'lists.2: isArray']);
  });

  it('counts each list as a level of the maxDepth option', () => {
    class Holder {
      @ValidateEach([IsArray(), IsInt({ each: true })]) matrix: unknown = [[1]];
    }

    expect(validateSync(new Holder(), { maxDepth: 3 })).toEqual([]);
    expect(() => validateSync(new Holder(), { maxDepth: 2 })).toThrow(ValidationDepthExceededError);
  });

  it('applies in its groups, the rules inside with it', async () => {
    const grouped = [ValidateEach(ValidateNested(), { groups: ['create'] })];

    expect(await failuresWith(grouped, [undefined], { groups: ['create'] })).toEqual(['value.0: nestedValidation']);
    expect(await failuresWith(grouped, undefined, { groups: ['create'] })).toEqual(['value: isArray']);
    expect(await failuresWith(grouped, undefined, { groups: ['update'] })).toEqual([]);
  });

  it('keeps an object rule from a value whose items it refuses', async () => {
    const seen: unknown[] = [];
    @ValidateObject({ validate: object => (seen.push(object), true) }, { properties: ['matrix'] })
    class Report {
      @ValidateEach([IsArray(), IsInt({ each: true })]) matrix: unknown = [['x']];
    }

    expect(failuresOf(await errorsOf(() => new Report()))).toEqual(['matrix.0.0: isInt']);
    expect(seen).toEqual([]);
  });

  it('replaces the one of the parent class', async () => {
    class Report {
      @ValidateEach(IsString()) values: unknown = [1];
    }
    class Child extends Report {
      @ValidateEach(IsInt()) override values: unknown = [1];
    }

    expect(failuresOf(await errorsOf(() => new Report()))).toEqual(['values.0: isString']);
    expect(await errorsOf(() => new Child())).toEqual([]);
  });
});
