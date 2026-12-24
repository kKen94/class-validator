import {
  AllowIf,
  ArrayMaxSize,
  Contains,
  IsArray,
  IsIn,
  IsInt,
  IsString,
  Length,
  MaxLength,
  MinLength,
  Validate,
  ValidateBy,
  ValidateNested,
  ValidateObject,
  ValidatePromise,
  ValidatorConstraint,
  validate,
  validateSync,
} from '../../src';
import type { MemberDecorator, ObjectValidator, ValidationArguments, ValidatorConstraintInterface } from '../../src';
import { errorsOf, failuresOf, messagesOf } from '../fixtures/failures';

class Post {
  @IsString({ each: true }) @MaxLength(5, { each: true }) tags: unknown = ['ok', 5, 'too long'];
}

/** The errors as plain data, as an API answers them. */
const asJson = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

describe('the errors of the items of a collection', () => {
  it('are children of the error of the property, one for each item that failed', async () => {
    expect(asJson(await errorsOf(() => new Post()))).toEqual([
      {
        property: 'tags',
        value: ['ok', 5, 'too long'],
        children: [
          {
            property: '1',
            value: 5,
            children: [],
            constraints: {
              isString: 'tags[1] must be a string',
              maxLength: 'tags[1] must be shorter than or equal to 5 characters',
            },
          },
          {
            property: '2',
            value: 'too long',
            children: [],
            constraints: { maxLength: 'tags[2] must be shorter than or equal to 5 characters' },
          },
        ],
      },
    ]);
  });

  it('are named by the position in an array or a Set, and by the key of a Map or a record', async () => {
    const id = Symbol('id');
    class Holder {
      @IsInt({ each: true }) array: unknown = [1, 'a'];
      @IsInt({ each: true }) set: unknown = new Set([1, 'b']);
      @IsInt({ each: true }) map: unknown = new Map<unknown, unknown>([
        ['key', 'c'],
        [7, 'd'],
        [id, 'e'],
        [{}, 'f'],
      ]);
      @IsInt({ each: 'record' }) record: unknown = { first: 1, second: 'g' };
    }
    const errors = await errorsOf(() => new Holder());

    expect(errors.map(error => error.children?.map(item => [item.property, item.value]))).toEqual([
      [['1', 'a']],
      [['1', 'b']],
      [
        ['key', 'c'],
        ['7', 'd'],
        ['Symbol(id)', 'e'],
        ['[object Object]', 'f'],
      ],
      [['second', 'g']],
    ]);
  });

  it('point to the collection as their target, on request', () => {
    const post = new Post();
    const [tags] = validateSync(post, { validationError: { target: true, value: false } });

    expect(tags?.target).toBe(post);
    expect(tags?.children?.map(item => item.target)).toEqual([post.tags, post.tags]);
    expect(tags?.children?.[0]?.target).toBe(post.tags);
    expect(tags?.children?.[0]).not.toHaveProperty('value');
  });

  it('leave the error of the property without constraints when it has none of its own', async () => {
    const [tags] = await errorsOf(() => new Post());

    expect(tags).not.toHaveProperty('constraints');
    expect(tags).not.toHaveProperty('contexts');
  });

  it('leave a value that is no collection the message of its own rule, next to another failure', () => {
    class Post {
      @ArrayMaxSize(2) @IsArray({ message: 'tags must be a list' }) @IsString({ each: true }) tags: unknown = 'news';
    }

    expect(validateSync(new Post())[0]?.constraints).toEqual({
      arrayMaxSize: 'tags must contain no more than 2 elements',
      isArray: 'tags must be a list',
    });
  });

  it('are one for an item with rules and properties, its own failures and those of its properties', async () => {
    class Line {
      @IsString() code: unknown = 1;
    }
    const isKnown: MemberDecorator = ValidateBy(
      { name: 'isKnown', validator: { validate: () => false, defaultMessage: () => '$property is not known' } },
      { each: true },
    );
    class Order {
      @isKnown @ValidateNested({ each: true }) lines: unknown = [new Line()];
    }
    const [lines] = await errorsOf(() => new Order());

    expect(lines?.children).toHaveLength(1);
    expect(lines?.children?.[0]?.constraints).toEqual({ isKnown: 'lines[0] is not known' });
    expect(lines?.children?.[0]?.children?.map(error => [error.property, error.constraints])).toEqual([
      ['code', { isString: 'code must be a string' }],
    ]);
  });

  it('come only for the values that failed: those that pass leave nothing', async () => {
    class Line {
      @IsString() code: unknown = 'a';
    }
    class Order {
      @ValidateNested({ each: true }) lines: unknown = [new Line(), Object.assign(new Line(), { code: 1 }), new Line()];
      @ValidateNested() first: unknown = new Line();
      @IsString({ each: true }) tags: unknown = ['a'];
    }
    const errors = await errorsOf(() => new Order());

    expect(errors.map(error => error.property)).toEqual(['lines']);
    expect(errors[0]?.children?.map(error => error.property)).toEqual(['1']);
  });

  it('hold the first failure of each item with stopAtFirstError, and every item is still looked at', async () => {
    const errors = await errorsOf(() => new Post(), { stopAtFirstError: true });

    expect(failuresOf(errors)).toEqual(['tags.1: isString', 'tags.2: maxLength']);
  });

  it('hold the context of the decorator, for each item', async () => {
    class Labels {
      @IsString({ each: true, context: { code: 'E1' } }) names: unknown = [1, 'a', 2];
    }
    const [names] = await errorsOf(() => new Labels());

    expect(names?.children?.map(item => item.contexts)).toEqual([
      { isString: { code: 'E1' } },
      { isString: { code: 'E1' } },
    ]);
  });

  it('keep the order of the items and of their rules, whatever rule ends first', async () => {
    const waits: MemberDecorator = ValidateBy(
      {
        name: 'waits',
        async: true,
        validator: {
          validate: async value => {
            await new Promise(resolve => setTimeout(resolve, 10 - Number(value) * 3));
            return false;
          },
        },
      },
      { each: true },
    );
    class List {
      @waits @IsIn([1, 2], { each: true }) items: unknown = [0, 1, 2, 3];
      @IsString() last: unknown = 1;
    }

    expect(failuresOf(await validate(new List()))).toEqual([
      'items.0: waits',
      'items.0: isIn',
      'items.1: waits',
      'items.2: waits',
      'items.3: waits',
      'items.3: isIn',
      'last: isString',
    ]);
  });

  it('show in the text of an error with the place of each item', async () => {
    const [tags] = await errorsOf(() => new Post());

    expect(tags?.toString()).toBe(
      'An instance of an object has failed the validation:\n' +
        ' - property tags[1] has failed the following constraints: isString, maxLength \n' +
        ' - property tags[2] has failed the following constraints: maxLength \n',
    );
  });
});

describe('the name of an item in a message', () => {
  const invalid = (values: unknown, each: true | 'record'): (() => object) => {
    class Holder {
      @ValidateBy({ name: 'never', validator: { validate: () => false, defaultMessage: () => '$property' } }, { each })
      notes = values;
    }
    return () => new Holder();
  };

  it('is a position in brackets, an identifier after a dot and any other key quoted', async () => {
    const record: unknown = JSON.parse(
      '{"en": 0, "a b": 1, "2": 2, "": 3, "__proto__": 4, "à": 5, "x-y": 6, "a\\"]": 7}',
    );

    expect(messagesOf(await errorsOf(invalid([0, 1], true)))).toEqual(['notes[0]', 'notes[1]']);
    expect(messagesOf(await errorsOf(invalid(new Set(['a']), true)))).toEqual(['notes[0]']);
    expect(messagesOf(await errorsOf(invalid(record, 'record')))).toEqual([
      'notes["2"]',
      'notes.en',
      'notes["a b"]',
      'notes[""]',
      'notes.__proto__',
      'notes.à',
      'notes["x-y"]',
      'notes["a\\"]"]',
    ]);
  });

  it('is the key of a Map as it is written, a number in brackets', async () => {
    const map = new Map<unknown, unknown>([
      ['en', 0],
      [2, 0],
      [-1.5, 0],
      [Symbol('id'), 0],
      [true, 0],
    ]);

    expect(messagesOf(await errorsOf(invalid(map, true)))).toEqual([
      'notes.en',
      'notes[2]',
      'notes[-1.5]',
      'notes["Symbol(id)"]',
      'notes.true',
    ]);
  });

  it('is escaped, so that a key cannot forge a line or a color of a log', async () => {
    const [error] = await errorsOf(invalid({ 'a\nb\u001B[31m': 0 }, 'record'));

    expect(messagesOf(error?.children ?? [])).toEqual(['notes["a\\nb\\u001b[31m"]']);
    expect(error?.children?.[0]?.property).toBe('a\nb\u001B[31m');
  });

  it('is cut after 100 characters of a key, which the error holds whole', async () => {
    const long = 'k'.repeat(101);
    const [error] = await errorsOf(invalid({ [long]: 0, ['k'.repeat(100)]: 0 }, 'record'));

    expect(messagesOf(error?.children ?? [])).toEqual([`notes["${'k'.repeat(100)}..."]`, `notes.${'k'.repeat(100)}`]);
    expect(error?.toString()).toContain(`property notes["${'k'.repeat(100)}..."] has failed`);
    expect(error?.children?.[0]?.property).toBe(long);
  });
});

describe('the constraintValues option of the errors', () => {
  const options = { validationError: { constraintValues: true } };

  it('gives the constraints of each failed rule that has some, under its key', async () => {
    class User {
      @Length(2, 20) @IsString() @Contains('a') name: unknown = 1;
      @MaxLength(3, { each: true }) tags: unknown = ['abcd'];
    }
    const [name, tags] = await errorsOf(() => new User(), options);

    expect(name?.constraintValues).toEqual({ isLength: [2, 20], contains: ['a', undefined] });
    expect(Object.keys(name?.constraints ?? {})).toEqual(['isLength', 'isString', 'contains']);
    expect(tags).not.toHaveProperty('constraintValues');
    expect(tags?.children?.[0]?.constraintValues).toEqual({ maxLength: [3] });
  });

  it('is off by default', async () => {
    class User {
      @MinLength(2) name: unknown = 'a';
    }

    for (const validationError of [undefined, {}, { constraintValues: false }]) {
      const [name] = await errorsOf(() => new User(), { validationError });
      expect(name?.constraints).toBeDefined();
      expect(name).not.toHaveProperty('constraintValues');
    }
  });

  it('gives the values of the rule itself, not copies', () => {
    const roles = ['user', 'admin'];
    class User {
      @IsIn(roles) role: unknown = 'guest';
    }

    expect(validateSync(new User(), options)[0]?.constraintValues?.isIn?.[0]).toBe(roles);
  });

  it('leaves out a rule without constraints, and the failures that the validation reports itself', async () => {
    class Holder {
      @IsString() name: unknown = 1;
      @IsString({ each: true }) tags: unknown = 1;
      @ValidateNested() child: unknown = 1;
    }
    const strict = { ...options, whitelist: true, forbidNonWhitelisted: true };
    const errors = await errorsOf(() => Object.assign(new Holder(), { extra: 1 }), strict);

    expect(errors).toHaveLength(4);
    for (const error of errors) expect(error).not.toHaveProperty('constraintValues');
  });

  it('gives those of the later one of two rules with one key, whose message stays', async () => {
    const never = (constraints?: unknown[]): MemberDecorator =>
      ValidateBy({
        name: 'never',
        constraints,
        validator: { validate: () => false, defaultMessage: () => '$constraint1' },
      });
    class Holder {
      @never(['first']) @never(['second']) both: unknown = 1;
      @never(['first']) @never() last: unknown = 1;
    }
    const [both, last] = await errorsOf(() => new Holder(), options);

    expect([both?.constraints, both?.constraintValues]).toEqual([{ never: 'second' }, { never: ['second'] }]);
    expect(last?.constraints).toEqual({ never: '$constraint1' });
    expect(last?.constraintValues ?? {}).toEqual({});
  });

  it('gives those of the rules of @Validate() and of an async rule', async () => {
    @ValidatorConstraint({ name: 'isFree', async: true })
    class IsFree implements ValidatorConstraintInterface {
      validate(_value: unknown, args: ValidationArguments): Promise<boolean> {
        return Promise.resolve(args.constraints.length === 0);
      }
    }
    class User {
      @Validate(IsFree, ['admin']) name: unknown = 'admin';
    }

    expect((await validate(new User(), options))[0]?.constraintValues).toEqual({ isFree: ['admin'] });
  });
});

describe('the maxErrors option', () => {
  const wrong = (count: number): unknown[] => Array.from({ length: count }, () => 1);

  class Address {
    @IsString({ each: true }) lines: unknown;

    constructor(lines: unknown = wrong(1)) {
      this.lines = lines;
    }
  }

  class List {
    @IsString({ each: true }) @Length(2, 3, { each: true }) items: unknown = wrong(5);
    @IsString({ each: true }) others: unknown = wrong(5);
    @IsString() name: unknown = 1;
  }

  it('looks at no more items after that many failed values, while the other properties are still validated', async () => {
    expect(failuresOf(await errorsOf(() => new List(), { maxErrors: 3 }))).toEqual([
      'items.0: isString',
      'items.0: isLength',
      'items.1: isString',
      'items.1: isLength',
      'items.2: isString',
      'items.2: isLength',
      'name: isString',
    ]);
  });

  it('counts a value once, however many of its rules fail, over the whole validation', async () => {
    class Line {
      @IsString() code: unknown = 1;
      @IsString() note: unknown = 1;
    }
    class Order {
      @IsString() @MinLength(3) first: unknown = 1;
      @ValidateNested({ each: true }) lines: unknown = [new Line(), new Line(), new Line()];
      @IsString({ each: true }) tags: unknown = [1];
    }

    // The first property and the two properties of the first line are three; those of the second line make five.
    expect(failuresOf(await errorsOf(() => new Order(), { maxErrors: 3 }))).toEqual([
      'first: isString',
      'first: minLength',
      'lines.0.code: isString',
      'lines.0.note: isString',
    ]);
    expect(failuresOf(await errorsOf(() => new Order(), { maxErrors: 4 }))).toEqual([
      'first: isString',
      'first: minLength',
      'lines.0.code: isString',
      'lines.0.note: isString',
      'lines.1.code: isString',
      'lines.1.note: isString',
    ]);
  });

  it('visits no item past the limit: their rules do not run', () => {
    let visited = 0;
    const counts: MemberDecorator = ValidateBy(
      {
        name: 'counts',
        validator: {
          validate: () => {
            visited++;
            return false;
          },
        },
      },
      { each: true },
    );
    class Big {
      @counts items: unknown = wrong(10_000);
    }

    expect(validateSync(new Big(), { maxErrors: 7 })[0]?.children).toHaveLength(7);
    expect(visited).toBe(7);
    visited = 0;
    expect(validateSync(new Big(), { maxErrors: Infinity })[0]?.children).toHaveLength(10_000);
    expect(visited).toBe(10_000);
  });

  it('is 1,000 by default', async () => {
    class Big {
      @IsString({ each: true }) items: unknown = wrong(1_500);
    }

    expect((await errorsOf(() => new Big()))[0]?.children).toHaveLength(1_000);
    expect((await errorsOf(() => new Big(), { maxErrors: undefined }))[0]?.children).toHaveLength(1_000);
  });

  it('does not limit the items that pass, nor the size of a collection', async () => {
    class Big {
      @IsInt({ each: true }) items: unknown = [...wrong(5_000), 'x'];
    }

    expect(failuresOf(await errorsOf(() => new Big(), { maxErrors: 1 }))).toEqual(['items.5000: isInt']);
  });

  it('reports no more unknown properties, and still strips every one of them', () => {
    const body = (): object => Object.assign(new List(), { a: 1, b: 2, c: 3, items: [], others: [], name: 'a' });
    const strict = { whitelist: true, forbidNonWhitelisted: true, maxErrors: 2 };

    expect(failuresOf(validateSync(body(), strict))).toEqual(['a: whitelistValidation', 'b: whitelistValidation']);
    const stripped = Object.assign(body(), { items: wrong(5) });
    validateSync(stripped, { whitelist: true, maxErrors: 1 });
    expect(Object.keys(stripped).sort()).toEqual(['items', 'name', 'others']);
  });

  it('leaves the items that it does not visit as they came, their unknown properties included', () => {
    class Line {
      @IsString() code: unknown = 1;
    }
    class Order {
      @ValidateNested({ each: true }) lines = [1, 2, 3].map(extra => Object.assign(new Line(), { extra }));
    }
    const order = new Order();
    validateSync(order, { whitelist: true, maxErrors: 2 });

    expect(order.lines).toEqual([{ code: 1 }, { code: 1 }, { code: 1, extra: 3 }]);
  });

  it('does not stop the object rules, nor the rules of a value', async () => {
    @ValidateObject({ validate: () => false }, { name: 'whole', properties: [] })
    class Form {
      @IsArray() @ArrayMaxSize(1) items: unknown = 'x';
    }

    expect(failuresOf(await errorsOf(() => new Form(), { maxErrors: 1 }))).toEqual([
      'items: isArray',
      'items: arrayMaxSize',
      ': whole',
    ]);
  });

  it('holds back the object rules that read a value whose items it left unchecked, at any depth', async () => {
    const read: string[] = [];
    const reads = (name: string): ObjectValidator => ({ validate: () => read.push(name) > 0 });

    @ValidateObject(reads('lines'), { name: 'lines', properties: ['lines'] })
    @ValidateObject(reads('address'), { name: 'address', properties: ['address'] })
    @ValidateObject(reads('note'), { name: 'note', properties: ['note', 'without rules'] })
    class Order {
      @IsString({ each: true }) tags: unknown = wrong(3);
      @IsInt({ each: true }) lines: unknown = ['unchecked'];
      @ValidateNested() address = new Address();
      @IsString() note = 'a';
    }

    expect(failuresOf(await errorsOf(() => new Order(), { maxErrors: 2 }))).toEqual([
      'tags.0: isString',
      'tags.1: isString',
    ]);
    expect(read).toEqual(['note', 'note']);

    read.length = 0;
    await errorsOf(() => Object.assign(new Order(), { lines: [], address: new Address([]) }), { maxErrors: 2 });
    expect(read).toEqual(['lines', 'address', 'note', 'lines', 'address', 'note']);
  });

  it('holds back the object rules that read a list, when an item of it was left unchecked while it waited', async () => {
    const read: unknown[] = [];

    class Line {
      @ValidatePromise() @IsString({ each: true }) notes: unknown = new Promise(resolve => setTimeout(resolve, 5, [1]));
    }
    @ValidateObject({ validate: value => read.push(value) > 0 }, { properties: ['lines'] })
    class Order {
      @ValidateNested({ each: true }) lines = [new Line()];
      @IsInt() total: unknown = 'x';
    }

    expect(failuresOf(await validate(new Order(), { maxErrors: 1 }))).toEqual(['total: isInt']);
    expect(read).toEqual([]);
  });

  it('holds back the object rules that read a property which the object may not have, reported or not', async () => {
    let calls = 0;

    @ValidateObject({ validate: () => ++calls > 0 }, { properties: ['secret'] })
    class Form {
      @AllowIf(() => false) @IsString() secret: unknown = 1;
    }
    class Holder {
      @IsString() name: unknown = 1;
      @ValidateNested() form = new Form();
    }
    class Plain {
      @IsString() note = 'a';
    }
    // The rule reads an object whose own class has no object rules.
    @ValidateObject({ validate: () => ++calls > 0 }, { properties: ['plain'] })
    class Reader {
      @IsString() name: unknown = 1;
      @ValidateNested() plain = Object.assign(new Plain(), { extra: 1 });
    }
    const strict = { whitelist: true, forbidNonWhitelisted: true };

    expect(failuresOf(await errorsOf(() => new Holder(), { ...strict, maxErrors: 1 }))).toEqual(['name: isString']);
    expect(failuresOf(await errorsOf(() => new Holder(), { ...strict, maxErrors: 2 }))).toEqual([
      'name: isString',
      'form.secret: whitelistValidation',
    ]);
    expect(failuresOf(await errorsOf(() => new Reader(), { ...strict, maxErrors: 1 }))).toEqual(['name: isString']);
    expect(calls).toBe(0);
  });

  it('gives the errors of the first items that failed when their rules are async, which all start at once', async () => {
    const settling: (() => void)[] = [];
    const fails: MemberDecorator = ValidateBy(
      {
        name: 'fails',
        async: true,
        validator: { validate: () => new Promise<boolean>(resolve => settling.push(() => resolve(false))) },
      },
      { each: true },
    );
    class Line {
      @fails codes: unknown = wrong(2);
      @IsString() note: unknown = 1;
    }
    class Big {
      @fails items: unknown = wrong(4);
      @ValidateNested() line = new Line();
      @fails others: unknown = wrong(2);
      @ValidateNested({ each: true }) lines: unknown = [new Line()];
      @IsString() name: unknown = 1;
    }
    const validation = validate(new Big(), { maxErrors: 3 });
    // The last item settles first.
    for (const settle of settling.reverse()) settle();

    // The value that failed without being in a collection is still there.
    const errors = await validation;
    expect(failuresOf(errors)).toEqual([
      'items.0: fails',
      'items.1: fails',
      'items.2: fails',
      'line.note: isString',
      'name: isString',
    ]);
    expect(errors.map(error => error.property)).toEqual(['items', 'line', 'name']);
  });

  it.each([0, -1, 1.5, Number.NaN, -Infinity, '3' as unknown as number, null as unknown as number])(
    'refuses %p with a RangeError',
    async maxErrors => {
      const error = new RangeError(
        `The maxErrors option must be a positive integer or Infinity, not ${String(maxErrors)}.`,
      );

      expect(() => validateSync(new List(), { maxErrors })).toThrow(error);
      await expect(validate(new List(), { maxErrors })).rejects.toThrow(error);
    },
  );
});
