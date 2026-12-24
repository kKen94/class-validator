import { runInNewContext } from 'node:vm';
import {
  Allow,
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  ValidateIf,
  ValidateNested,
  ValidatePromise,
  validate,
  validateSync,
} from '../../src';
import { OmitType } from '../../src/mapped-types';
import { errorsOf, failuresOf, messagesOf } from '../fixtures/failures';

class Author {
  @IsString() name: unknown = 'Ada';
}

class Post {
  @ValidateNested() author: unknown = new Author();
  @IsString({ each: true }) tags: unknown = ['a'];
  @IsInt({ each: 'record' }) votes: unknown = { ada: 1 };
}

const post = (values: object) => (): Post => Object.assign(new Post(), values);

describe('a rule with each: true', () => {
  it.each([
    ['null', null],
    ['undefined', undefined],
    ['a string', 'abc'],
    ['a number', 5],
    ['a boolean', true],
    ['a function', () => ['a']],
    ['an object with a length', { length: 1, 0: 'a' }],
    ['a typed array', new Uint8Array([1])],
    ['a Buffer', Buffer.from('a')],
    ['a plain object', { 0: 'a' }],
    ['an empty object', {}],
  ])('fails for %s, which is no collection', async (_name, tags) => {
    const errors = await errorsOf(post({ tags }));

    expect(errors.map(error => [error.property, error.children, error.constraints])).toEqual([
      ['tags', [], { isArray: 'tags must be an array' }],
    ]);
  });

  it('fails for a generator, which is no collection, and does not run it', async () => {
    const letters = (function* () {
      yield 'a';
    })();

    for (const errors of [validateSync(post({ tags: letters })()), await validate(post({ tags: letters })())]) {
      expect(errors.map(error => error.constraints)).toEqual([{ isArray: 'tags must be an array' }]);
    }
    expect(letters.next()).toEqual({ value: 'a', done: false });
  });

  it('takes an array, a Set and a Map, and their subclasses', async () => {
    class Tags extends Array<string> {}
    class TagSet extends Set<string> {}
    class TagMap extends Map<string, string> {
      override readonly [Symbol.toStringTag] = 'Tags';
    }
    const collections = [
      ['a'],
      new Set(['a']),
      new Map([[1, 'a']]),
      Tags.of('a'),
      new TagSet(['a']),
      new TagMap([['key', 'a']]),
    ];

    for (const tags of collections) expect(await errorsOf(post({ tags }))).toEqual([]);
  });

  it('takes the collections of another realm, and checks their items', async () => {
    for (const source of ['["a", 1]', 'new Set(["a", 1])', 'new Map([["x", "a"], [1, 1]])']) {
      const tags: unknown = runInNewContext(source);

      expect(failuresOf(await errorsOf(post({ tags })))).toEqual(['tags.1: isString']);
    }
  });

  it('fails for an object that only takes the name or the prototype of a collection', async () => {
    const claims = [
      { [Symbol.toStringTag]: 'Set' },
      Object.create(Map.prototype) as object,
      Object.create(Array.prototype) as object,
    ];

    for (const tags of claims) {
      for (const errors of [validateSync(post({ tags })()), await validate(post({ tags })())]) {
        expect(failuresOf(errors)).toEqual(['tags: isArray']);
      }
    }
  });

  it('passes an empty collection, which @ArrayNotEmpty() refuses', async () => {
    class Strict {
      @ArrayNotEmpty() @IsString({ each: true }) tags: unknown = [];
    }

    for (const tags of [[], new Set(), new Map()]) expect(await errorsOf(post({ tags }))).toEqual([]);
    expect(failuresOf(await errorsOf(() => new Strict()))).toEqual(['tags: arrayNotEmpty']);
  });

  it('takes a hole of an array as an item that is undefined', async () => {
    const tags = ['a'];
    tags[2] = 'c';
    const [error] = await errorsOf(post({ tags }));

    expect(error?.children?.map(item => [item.property, item.value, item.constraints])).toEqual([
      ['1', undefined, { isString: 'tags[1] must be a string' }],
    ]);
  });
});

describe("a rule with each: 'record'", () => {
  it.each([
    ['null', null],
    ['undefined', undefined],
    ['a string', 'abc'],
    ['a number', 5],
    ['a function', () => 1],
    ['an array', [1]],
    ['a Set', new Set([1])],
    ['a Map', new Map([['ada', 1]])],
    ['an instance of a class', new Author()],
    ['a Date', new Date(0)],
  ])('fails for %s, which is no record', async (_name, votes) => {
    const errors = await errorsOf(post({ votes }));

    expect(errors.map(error => [error.property, error.children, error.constraints])).toEqual([
      ['votes', [], { isObject: 'votes must be an object' }],
    ]);
  });

  it('takes a plain object, one without a prototype and one of another realm', async () => {
    const bare = Object.assign(Object.create(null) as object, { ada: 1 });
    const foreign: unknown = runInNewContext('({ ada: 1 })');

    for (const votes of [{ ada: 1 }, {}, bare, foreign]) expect(await errorsOf(post({ votes }))).toEqual([]);
  });

  it('checks the values of a record of another realm, and refuses an instance of a class of it', async () => {
    const votes: unknown = runInNewContext('({ ada: 1, bob: "x" })');
    const instance: unknown = runInNewContext('class Votes { ada = 1 }; new Votes()');

    expect(failuresOf(await errorsOf(post({ votes })))).toEqual(['votes.bob: isInt']);
    expect(failuresOf(await errorsOf(post({ votes: instance })))).toEqual(['votes: isObject']);
  });
});

describe('a value of another shape', () => {
  it('fails once when @IsArray() or @IsObject() already refused it, whose own message stays', async () => {
    class First {
      @IsArray({ message: 'a list of tags' }) @IsString({ each: true }) tags: unknown = 'abc';
      @IsObject({ message: 'the votes by name' }) @IsInt({ each: 'record' }) votes: unknown = 5;
    }
    class Last {
      @IsString({ each: true }) @IsArray({ message: 'a list of tags' }) tags: unknown = 'abc';
      @IsInt({ each: 'record' }) @IsObject({ message: 'the votes by name' }) votes: unknown = 5;
    }

    for (const Dto of [First, Last]) {
      expect((await errorsOf(() => new Dto())).map(error => error.constraints)).toEqual([
        { isArray: 'a list of tags' },
        { isObject: 'the votes by name' },
      ]);
    }
  });

  it('gives the message of the messages option, and never that of the rule, which is about the items', async () => {
    class Own {
      @IsString({ each: true, message: '$property is no word' }) tags: unknown = 'abc';
      @IsInt({ each: 'record', message: '$property is no number' }) votes: unknown = 5;
      @IsString({ each: true, message: '$property is no word' }) words: unknown = [1];
    }

    expect(messagesOf(await errorsOf(() => new Own()))).toEqual([
      'tags must be an array',
      'votes must be an object',
      'words[0] is no word',
    ]);
    const messages = ({ rule }: { rule: string }): string => `${rule} of $property`;
    expect(messagesOf(await errorsOf(() => new Own(), { messages }))).toEqual([
      'isArray of tags',
      'isObject of votes',
      'words[0] is no word',
    ]);
  });

  it('is accepted by the rules with each that check nothing', async () => {
    class Loose {
      @IsOptional({ each: true }) optional: unknown = 'abc';
      @ValidateIf(() => true, { each: 'record' }) conditional: unknown = 5;
      // JavaScript can give @Allow() an each that its type refuses.
      @Allow({ each: true } as object) allowed: unknown = null;
      @ValidatePromise({ each: true }) awaited: unknown = undefined;
    }

    expect(await errorsOf(() => new Loose())).toEqual([]);
  });

  it('is accepted when the validateIf option leaves out every rule of the items, which is asked once', () => {
    let asked = 0;
    const whenListed = (list: Conditional): boolean => {
      asked++;
      return list.isListed;
    };
    class Conditional {
      isListed = false;
      @IsString({ each: true, validateIf: whenListed })
      @ArrayMaxSize(1, { validateIf: whenListed })
      tags: unknown = 'abc';
    }

    expect(validateSync(new Conditional())).toEqual([]);
    expect(asked).toBe(2);
    asked = 0;
    expect(failuresOf(validateSync(Object.assign(new Conditional(), { isListed: true, tags: ['a', 1, 2] })))).toEqual([
      'tags: arrayMaxSize',
      'tags.1: isString',
      'tags.2: isString',
    ]);
    expect(asked).toBe(2);
  });

  it('leaves the other rules of the items when validateIf leaves out some of them', async () => {
    class Partial {
      @IsString({ each: true, validateIf: () => false })
      @IsInt({ each: true, validateIf: (_object, value) => Array.isArray(value) })
      tags: unknown = ['a', 1];
    }

    expect(failuresOf(await errorsOf(() => new Partial()))).toEqual(['tags.0: isInt']);
    expect(await errorsOf(() => Object.assign(new Partial(), { tags: 'abc' }))).toEqual([]);
  });
});

describe('a property with rules about itself and about its items', () => {
  class List {
    @IsString({ each: true }) @ArrayMaxSize(1) @IsArray() tags: unknown = ['a', 1];
  }

  it('has both checked, the rules about the value first wherever they are written', async () => {
    expect(failuresOf(await errorsOf(() => new List()))).toEqual(['tags: arrayMaxSize', 'tags.1: isString']);
    expect(messagesOf(await errorsOf(() => new List()))).toEqual([
      'tags must contain no more than 1 elements',
      'tags[1] must be a string',
    ]);
  });

  it('reports each shape that its rules ask for, and the first one only with stopAtFirstError', async () => {
    class Contradiction {
      @IsString({ each: true }) @IsInt({ each: 'record' }) both: unknown = 'abc';
      @ValidateNested({ groups: ['a'], message: 'first' })
      @ValidateNested({ groups: ['b'], message: 'second' })
      nested: unknown = 'abc';
    }
    const groups = ['a', 'b'];

    expect(
      (await errorsOf(() => new Contradiction(), { groups, always: true })).map(error => error.constraints),
    ).toEqual([
      { isArray: 'both must be an array', isObject: 'both must be an object' },
      { nestedValidation: 'second' },
    ]);
    expect(
      (await errorsOf(() => new Contradiction(), { groups, always: true, stopAtFirstError: true })).map(
        error => error.constraints,
      ),
    ).toEqual([{ isArray: 'both must be an array' }, { nestedValidation: 'first' }]);
  });

  it('has its items looked at only when the value itself passed, with stopAtFirstError', async () => {
    const options = { stopAtFirstError: true };

    expect(failuresOf(await errorsOf(() => new List(), options))).toEqual(['tags: arrayMaxSize']);
    expect(failuresOf(await errorsOf(() => Object.assign(new List(), { tags: [1] }), options))).toEqual([
      'tags.0: isString',
    ]);
  });
});

describe('@ValidateNested()', () => {
  it.each([
    ['null', null],
    ['undefined', undefined],
    ['a string', 'Ada'],
    ['a number', 5],
    ['a function', () => new Author()],
    ['an array', [new Author()]],
    ['an empty array', []],
    ['a Set', new Set([new Author()])],
    ['a Map', new Map([['first', new Author()]])],
    ['an array of another realm', runInNewContext('[]')],
  ])('fails for %s, which is not one object', async (_name, author) => {
    const errors = await errorsOf(post({ author }));

    expect(errors.map(error => [error.property, error.children, error.constraints])).toEqual([
      ['author', [], { nestedValidation: 'author must be an object' }],
    ]);
  });

  it('takes one object in each item with each, never null, undefined, a primitive or another list', async () => {
    class Shelf {
      @ValidateNested({ each: true }) authors: unknown = [
        new Author(),
        null,
        undefined,
        'Ada',
        [],
        [new Author()],
        Object.assign(new Author(), { name: 1 }),
      ];
    }

    expect(messagesOf(await errorsOf(() => new Shelf()))).toEqual([
      'authors[1] must be an object',
      'authors[2] must be an object',
      'authors[3] must be an object',
      'authors[4] must be an object',
      'authors[5] must be an object',
      'name must be a string',
    ]);
  });

  it('reports a nested object without rules as unknown, a Date too', async () => {
    const unknownValue = 'an unknown value was passed to the validate function';

    for (const author of [{ name: 'Ada' }, new Date(0), new (class Plain {})()]) {
      const [error] = await errorsOf(post({ author }));

      expect(error?.constraints).toBeUndefined();
      expect(error?.children?.map(child => [child.property, child.constraints])).toEqual([['', { unknownValue }]]);
    }
  });
});

describe('the shapes that a class inherits', () => {
  it('are those of the rules, in a subclass and in a mapped type', async () => {
    class Article extends Post {
      @IsString() title: unknown = 'a';
    }
    const wrong = { author: [], tags: 'abc', votes: 5 };

    for (const Dto of [Article, OmitType(Article, ['title'])]) {
      expect(messagesOf(await errorsOf(() => Object.assign(new Dto(), wrong)))).toEqual([
        'author must be an object',
        'tags must be an array',
        'votes must be an object',
      ]);
    }
  });
});
