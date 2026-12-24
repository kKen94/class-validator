import {
  AllowIf,
  Allow,
  AnyOf,
  ArrayMaxSize,
  Contains,
  Equals,
  IsArray,
  IsBoolean,
  IsDefined,
  IsEmail,
  IsIn,
  IsInstance,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsNotEmptyObject,
  IsNullable,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsTuple,
  IsUrl,
  IsUUID,
  MaxLength,
  Min,
  registerDecorator,
  ValidateBy,
  ValidateEach,
  ValidateIf,
  ValidateNested,
  ValidateObject,
  ValidatePromise,
  ValidationDepthExceededError,
  getMetadataStorage,
  validate,
  validateSync,
} from '../../src';
import type {
  MemberDecorator,
  RuleDecorator,
  RuleList,
  ValidationArguments,
  ValidationOptions,
  ValidatorOptions,
} from '../../src';
import { errorsOf, failuresOf, messagesOf } from '../fixtures/failures';

/** The errors of a value of a property with the rules given. */
async function errorsWith(rule: RuleDecorator, value: unknown, options?: ValidatorOptions): Promise<string[]> {
  class Holder {
    value = value;
  }
  rule(Holder.prototype, 'value');
  return failuresOf(await errorsOf(() => new Holder(), options));
}

/** An async rule that records the values it checks, and passes those that are 'ok'. */
function slowRule(calls: unknown[]): RuleDecorator {
  return ValidateBy({
    name: 'slow',
    async: true,
    validator: {
      validate: value => {
        calls.push(value);
        return Promise.resolve(value === 'ok');
      },
      defaultMessage: () => '$property must be ok',
    },
  });
}

describe('@AnyOf()', () => {
  it('passes a value that passes one of its alternatives', async () => {
    class Search {
      @AnyOf([IsUUID(), IsMongoId()]) id: unknown;
      @AnyOf([IsString(), [IsArray(), IsString({ each: true })]]) words: unknown;

      constructor(id: unknown, words: unknown) {
        this.id = id;
        this.words = words;
      }
    }

    expect(await errorsOf(() => new Search('507f1f77bcf86cd799439011', 'one'))).toEqual([]);
    expect(await errorsOf(() => new Search('e85d42bb-1b23-4d1a-8b6a-1f2d3c4b5a69', ['one', 'two']))).toEqual([]);

    const errors = await errorsOf(() => new Search('x', ['one', 2]));
    expect(failuresOf(errors)).toEqual(['id: anyOf', 'words.1: isString']);
    expect(messagesOf(errors)).toEqual(['id must be a UUID or id must be a mongodb id', 'words[1] must be a string']);
  });

  it('lets the empty string of a form pass where the other rules of the property still hold', async () => {
    const message = '$property must be a URL or empty';
    class Profile {
      @AnyOf([Equals(''), IsUrl()], { message }) @IsString() website: unknown;

      constructor(website: unknown) {
        this.website = website;
      }
    }

    expect(await errorsOf(() => new Profile(''))).toEqual([]);
    expect(await errorsOf(() => new Profile('https://example.com'))).toEqual([]);
    expect(messagesOf(await errorsOf(() => new Profile('x')))).toEqual(['website must be a URL or empty']);
    expect(failuresOf(await errorsOf(() => new Profile(5)))).toEqual(['website: anyOf', 'website: isString']);
  });

  it('tries the alternatives in their order, until the value passes one', () => {
    const tried: string[] = [];
    const rule = (name: string, passes: boolean): RuleDecorator =>
      ValidateBy({ name, validator: { validate: () => (tried.push(name), passes) } });
    class Holder {
      @AnyOf([rule('first', false), rule('second', true), rule('third', true)]) value: unknown;
    }

    expect(validateSync(new Holder())).toEqual([]);
    expect(tried).toEqual(['first', 'second']);
  });

  it('looks into the value only once every rule about the value itself passed', async () => {
    const seen: unknown[] = [];
    const record = ValidateBy(
      { name: 'record', validator: { validate: value => (seen.push(value), true) } },
      { each: true },
    );
    // The size is written after the rule of the items, and the first rule that fails ends the alternative.
    const list = [record, ArrayMaxSize(1), Contains('never')];

    expect(await errorsWith(AnyOf([list, IsInt()]), ['a', 'b'])).toEqual(['value: anyOf']);
    expect(seen).toEqual([]);
  });

  describe('when the value passes no alternative', () => {
    class Circle {
      @IsInt() radius: unknown = 1;
    }
    class Square {
      @IsInt() side: unknown = 1;
    }
    const shape = AnyOf([
      [IsInstance(Circle), ValidateNested()],
      [IsInstance(Square), ValidateNested()],
    ]);

    it('has all the errors of the one that failed only inside', async () => {
      expect(await errorsWith(shape, Object.assign(new Square(), { side: 'x' }))).toEqual(['value.side: isInt']);
      expect(await errorsWith(AnyOf([IsInt(), IsTuple([IsInt(), IsString()])]), [1, 2])).toEqual(['value.1: isString']);
      const pair = AnyOf([IsInt(), [IsTuple([IsString(), IsInt()]), IsNotEmpty({ each: true })]]);
      expect(await errorsWith(pair, ['', 'x'])).toEqual(['value.1: isInt', 'value.0: isNotEmpty']);
    });

    it('has the message and the context of each rule of that one', async () => {
      const own = { each: true, message: '$property is no word', context: { code: 3 } };
      class Holder {
        @AnyOf([IsInt(), [IsArray(), IsString(own)]]) words: unknown = ['a', 5];
      }
      const [error] = await errorsOf(() => new Holder());

      expect(error?.constraints).toBeUndefined();
      expect(error?.children?.[0]).toMatchObject({
        property: '1',
        constraints: { isString: 'words[1] is no word' },
        contexts: { isString: { code: 3 } },
      });
    });

    it('fails itself when none failed only inside, or more than one', async () => {
      const lists = AnyOf([
        [IsArray(), IsString({ each: true })],
        [IsArray(), IsInt({ each: true })],
      ]);

      expect(await errorsWith(shape, 'x')).toEqual(['value: anyOf']);
      expect(await errorsWith(lists, [2, 1])).toEqual([]);
      expect(await errorsWith(lists, ['a', 1])).toEqual(['value: anyOf']);
    });

    it('tells the first message of each alternative, however deep', async () => {
      class Drawing {
        @AnyOf([[IsArray(), ValidateNested({ each: true })], [IsArray(), IsInt({ each: true })], IsString()])
        content: unknown = [new Circle(), Object.assign(new Circle(), { radius: 'x' })];
      }

      expect(messagesOf(await errorsOf(() => new Drawing()))).toEqual([
        'radius must be an integer number or content[0] must be an integer number or content must be a string',
      ]);
    });

    it('tells the messages in the order of the values and of their rules, whatever fails first', async () => {
      /** Fails after a time that depends on the value. */
      const late = (name: string, timeOf: (value: unknown) => number, options?: ValidationOptions): RuleDecorator =>
        ValidateBy(
          {
            name,
            async: true,
            validator: {
              validate: value => new Promise(resolve => setTimeout(resolve, timeOf(value), false)),
              defaultMessage: () => `$property is ${name}`,
            },
          },
          options,
        );
      class Holder {
        @AnyOf([
          [IsArray(), late('slow', value => (value === 'a' ? 10 : 1), { each: true })],
          [IsArray(), late('later', () => 10, { each: true }), late('sooner', () => 1, { each: true })],
          [IsArray(), AnyOf([late('nested', () => 10)], { each: true }), late('next', () => 1, { each: true })],
        ])
        value: unknown = ['a', 'b'];
      }

      expect(messagesOf(await validate(new Holder()))).toEqual([
        'value[0] is slow or value[0] is later or value[0] is nested',
      ]);
    });

    it('tells the first item that a union inside an alternative refuses', async () => {
      const numbers = AnyOf([IsInt(), [IsArray(), IsInt({ each: true })]]);

      class Holder {
        @AnyOf([
          [IsArray(), numbers],
          [IsArray(), IsBoolean({ each: true })],
        ])
        values = ['x', 'y'];
      }

      expect(messagesOf(await errorsOf(() => new Holder()))).toEqual([
        'values[0] must be an integer number or values[0] must be a boolean value',
      ]);
    });

    it('tells each text once, and leaves out the empty ones', async () => {
      class Holder {
        @AnyOf([
          [IsString({ message: 'a text' }), MaxLength(5)],
          [IsString({ message: 'a text' }), IsEmail()],
          ValidateBy({ name: 'silent', validator: { validate: () => false } }),
          IsInt(),
        ])
        value: unknown = null;
      }
      const [error] = await errorsOf(() => new Holder(), { validationError: { constraintValues: true } });

      expect(error?.constraints).toEqual({ anyOf: 'a text or value must be an integer number' });
      expect(error?.constraintValues).toEqual({ anyOf: ['a text', 'value must be an integer number'] });
    });

    it('has the message of the decorator, or of the messages option, which get those of the alternatives', () => {
      const received: unknown[] = [];
      const message = (args: ValidationArguments): string => {
        received.push(args);
        return `$property: ${args.constraints.join(' / ')}`;
      };
      class Holder {
        @AnyOf([IsString(), IsInt()], { message, context: { code: 7 } }) own: unknown = null;
        @AnyOf([IsString(), IsInt()]) translated: unknown = null;
      }
      const holder = new Holder();
      const messages = (args: { rule: string; constraints: unknown[] }): string | undefined =>
        args.rule === 'anyOf' ? `$property, one of: ${args.constraints.join('; ')}` : undefined;
      const errors = validateSync(holder, { messages });

      expect(messagesOf(errors)).toEqual([
        'own: own must be a string / own must be an integer number',
        'translated, one of: translated must be a string; translated must be an integer number',
      ]);
      expect(errors[0]?.contexts).toEqual({ anyOf: { code: 7 } });
      expect(received).toEqual([
        {
          targetName: 'Holder',
          property: 'own',
          key: undefined,
          object: holder,
          root: holder,
          context: undefined,
          value: null,
          constraints: ['own must be a string', 'own must be an integer number'],
        },
      ]);
      expect(messagesOf(validateSync(holder, { dismissDefaultMessages: true }))).toEqual(['own: ', '']);
    });
  });

  it('lets a value through with a condition of an alternative, and with one of the property', async () => {
    const nullable = AnyOf([[IsNullable(), IsString()], IsInt()]);
    const conditional = AnyOf([[ValidateIf((_object, value) => value === 'x'), IsInt()], IsArray()]);

    expect(await errorsWith(nullable, null)).toEqual([]);
    expect(await errorsWith(nullable, undefined)).toEqual(['value: anyOf']);
    expect(await errorsWith(conditional, 'y')).toEqual([]);
    expect(await errorsWith(conditional, 'x')).toEqual(['value: anyOf']);
    expect(await errorsWith(AnyOf([Allow(), IsInt()]), undefined)).toEqual([]);

    class Holder {
      @IsOptional() @AnyOf([IsString(), IsInt()]) value: unknown;
    }
    expect(await errorsOf(() => new Holder())).toEqual([]);
  });

  it('asks the validateIf option of a rule inside it, and its own once', async () => {
    const asked: unknown[] = [];
    const validateIf = (_object: object, value: unknown): boolean => (asked.push(value), value === 'x');

    expect(
      await errorsWith(AnyOf([[IsString(), IsInt({ validateIf: (_object, value) => value === 'x' })]]), 'y'),
    ).toEqual([]);
    expect(await errorsWith(AnyOf([IsInt()], { validateIf }), 'y')).toEqual([]);
    expect(await errorsWith(AnyOf([IsInt()], { validateIf }), 'x')).toEqual(['value: anyOf']);
    // Once for each validation: with validateSync, and then with validate.
    expect(asked).toEqual(['y', 'y', 'x', 'x']);
  });

  it('shows the empty string that an alternative asks for', () => {
    class Post {
      @Equals('') note = 'a';
      @AnyOf([Equals(''), IsIn(['', 'draft'])]) status = 'a';
    }

    expect(validateSync(new Post()).map(error => error.constraints)).toEqual([
      { equals: 'note must be equal to ""' },
      { anyOf: 'status must be equal to "" or status must be one of the following values: "", draft' },
    ]);
  });

  it('gives each item one alternative, not always the same', async () => {
    class Entity {
      @IsInt() id: unknown;
      constructor(id: unknown) {
        this.id = id;
      }
    }
    class Holder {
      @AnyOf([ValidateNested(), IsNumber()], { each: true }) entities: unknown = [
        new Entity(1),
        2,
        new Entity('x'),
        'y',
      ];
      @AnyOf([IsString(), IsInt()], { each: 'record' }) byName: unknown = { first: 1, second: 'x', third: null };
      @AnyOf([IsString(), IsInt()], { each: true }) list: unknown = 'x';
    }
    const errors = await errorsOf(() => new Holder());

    expect(failuresOf(errors)).toEqual([
      'entities.2.id: isInt',
      'entities.3: anyOf',
      'byName.third: anyOf',
      'list: isArray',
    ]);
    expect(messagesOf(errors)[1]).toBe(
      'entities[3] must be an object or entities[3] must be a number conforming to the specified constraints',
    );
  });

  describe('with async rules', () => {
    it('waits for those of an alternative before it tries the next', async () => {
      const calls: unknown[] = [];
      class Holder {
        value: unknown;
        constructor(value: unknown) {
          this.value = value;
        }
      }
      AnyOf([slowRule(calls), [IsString(), slowRule(calls)]])(Holder.prototype, 'value');

      expect(await validate(new Holder('ok'))).toEqual([]);
      expect(calls).toEqual(['ok']);
      calls.length = 0;
      expect(messagesOf(await validate(new Holder('no')))).toEqual(['value must be ok']);
      expect(calls).toEqual(['no', 'no']);
      calls.length = 0;
      expect(failuresOf(await validate(new Holder(1)))).toEqual(['value: anyOf']);
      expect(calls).toEqual([1]);
    });

    it('runs no rule of an alternative after one that failed', async () => {
      const calls: string[] = [];
      const next = (): RuleDecorator =>
        ValidateBy({ name: 'next', validator: { validate: () => (calls.push('next'), true) } });
      class Holder {
        @AnyOf([[slowRule([]), next()], IsString()]) value = 'no';
      }

      expect(await validate(new Holder())).toEqual([]);
      expect(calls).toEqual([]);
    });

    it('skips them in validateSync, and passes an alternative whose other rules passed', () => {
      const calls: unknown[] = [];
      class Holder {
        @AnyOf([
          [IsInt(), slowRule(calls)],
          [IsString(), slowRule(calls)],
        ])
        value: unknown = 'no';
      }

      expect(validateSync(new Holder())).toEqual([]);
      expect(calls).toEqual([]);
    });

    it('holds the rules after it with stopAtFirstError, and the object rules that read the property', async () => {
      const calls: string[] = [];
      const after = (): RuleDecorator =>
        ValidateBy({ name: 'after', validator: { validate: () => (calls.push('after'), true) } });
      class Holder {
        value: unknown;
        constructor(value: unknown) {
          this.value = value;
        }
      }
      AnyOf([slowRule([])])(Holder.prototype, 'value');
      after()(Holder.prototype, 'value');
      ValidateObject({ validate: () => (calls.push('object'), true) })(Holder);

      expect(failuresOf(await validate(new Holder('no'), { stopAtFirstError: true }))).toEqual(['value: anyOf']);
      expect(calls).toEqual([]);
      expect(await validate(new Holder('ok'), { stopAtFirstError: true })).toEqual([]);
      expect(calls).toEqual(['after', 'object']);
    });

    it('rejects with what a rule throws, and tries nothing more', async () => {
      const calls: string[] = [];
      const broken = ValidateBy({
        name: 'broken',
        async: true,
        validator: { validate: () => Promise.reject(new Error('The database is down.')) },
      });
      const record = (): RuleDecorator =>
        ValidateBy({ name: 'record', validator: { validate: () => (calls.push('called'), true) } });
      class Holder {
        value = 'x';
      }
      AnyOf([[broken, record()], record()])(Holder.prototype, 'value');
      record()(Holder.prototype, 'value');
      // The rule of another property throws while the first alternative is still waiting.
      const fails = ValidateBy({
        name: 'fails',
        async: true,
        validator: { validate: () => new Promise(resolve => setTimeout(resolve, 5, false)) },
      });
      class Pair {
        first = 'x';
        second = 'x';
      }
      AnyOf([fails, record()])(Pair.prototype, 'first');
      broken(Pair.prototype, 'second');

      await expect(validate(new Holder(), { stopAtFirstError: true })).rejects.toThrow('The database is down.');
      await expect(validate(new Pair())).rejects.toThrow('The database is down.');
      expect(calls).toEqual([]);
    });
  });

  it('adds up with the other rules of the property, a second @AnyOf() included', async () => {
    class Holder {
      @AnyOf([IsString(), IsInt()]) @AnyOf([Equals('a'), Equals(1)]) @IsDefined() twice: unknown = 'b';
      @IsString() @AnyOf([Equals('a'), Equals(1)]) both: unknown = 1;
    }
    class Child extends Holder {
      @AnyOf([Equals('b')]) override twice: unknown = 'b';
    }

    expect(failuresOf(await errorsOf(() => new Holder()))).toEqual(['twice: anyOf', 'both: isString']);
    // The decorator of the subclass replaces those of the parent.
    expect(failuresOf(await errorsOf(() => new Child()))).toEqual(['both: isString']);
  });

  it('gives one error to an object that a second rule validates too', async () => {
    class Item {
      @IsInt() id: unknown = 'x';
    }
    class Holder {
      @ValidateNested() @AnyOf([ValidateNested(), IsInt()]) item: unknown = new Item();
    }

    const errors = await errorsOf(() => new Holder());
    expect(failuresOf(errors)).toEqual(['item.id: isInt']);
    // The errors of the object are right in the one of the property, as without a union.
    expect(errors[0]?.children?.map(({ property }) => property)).toEqual(['id']);
  });

  it('holds the rules after it until it settles, so that they see the object without what it removes', async () => {
    class Item {
      @IsOptional() @IsInt() id?: number;
    }
    class Holder {
      @AnyOf([slowRule([]), IsNotEmptyObject()]) @ValidateNested() item = Object.assign(new Item(), { evil: 1 });
    }
    const holder = new Holder();

    expect(await validate(holder, { whitelist: true })).toEqual([]);
    expect(holder.item).toEqual(new Item());
  });

  it('adds up the items that two unions refuse', async () => {
    class Holder {
      @AnyOf([IsInt(), [IsArray(), IsInt({ each: true })]])
      @AnyOf([IsInt(), [IsArray(), IsString({ each: true })]])
      values = ['x', 5];
    }

    expect(failuresOf(await errorsOf(() => new Holder())).sort()).toEqual(['values.0: isInt', 'values.1: isString']);
  });

  it('gives the items of the alternative that was meant their order, whatever settles first', async () => {
    class Item {
      @ValidateBy({
        name: 'late',
        async: true,
        validator: { validate: wait => new Promise(resolve => setTimeout(resolve, Number(wait), false)) },
      })
      wait: number;
      constructor(wait: number) {
        this.wait = wait;
      }
    }
    class Holder {
      @AnyOf([IsString(), ValidateNested({ each: true })]) items = [new Item(9), new Item(5), new Item(1)];
    }

    expect(failuresOf(await validate(new Holder()))).toEqual([
      'items.0.wait: late',
      'items.1.wait: late',
      'items.2.wait: late',
    ]);
  });

  it('gives the failures of two unions the order of the rules, whatever settles first', async () => {
    const late = (wait: number): MemberDecorator =>
      ValidateBy({
        name: 'late',
        async: true,
        validator: {
          validate: () => new Promise(resolve => setTimeout(resolve, wait, false)),
          defaultMessage: () => `after ${String(wait)}`,
        },
      });
    class Holder {
      @late(5) @IsInt() @AnyOf([late(1)]) value = 'x';
      @AnyOf([late(5)]) @AnyOf([late(1)]) down = 'x';
      @AnyOf([late(1)]) @AnyOf([late(5)]) up = 'x';
    }

    const errors = await validate(new Holder());

    expect(errors.map(({ constraints }) => Object.entries(constraints ?? {}))).toEqual([
      [
        ['late', 'after 5'],
        ['isInt', 'value must be an integer number'],
        ['anyOf', 'after 1'],
      ],
      // Two rules with one key: the last one keeps its message.
      [['anyOf', 'after 1']],
      [['anyOf', 'after 5']],
    ]);
  });

  it('applies in the groups of the decorator, the rules inside with it', async () => {
    const grouped = AnyOf([ValidateNested(), IsInt()], { groups: ['create'] });

    expect(await errorsWith(grouped, undefined, { groups: ['create'] })).toEqual(['value: anyOf']);
    expect(await errorsWith(grouped, undefined, { groups: ['update'] })).toEqual([]);
    expect(await errorsWith(AnyOf([ValidateNested(), IsInt()], { always: true }), null, { groups: ['x'] })).toEqual([
      'value: anyOf',
    ]);
    // Without groups of its own it is a rule as any other, which a validation of a group leaves out.
    expect(await errorsWith(AnyOf([ValidateNested(), IsInt()]), undefined, { groups: ['create'] })).toEqual([]);
  });
});

describe('the whitelist and @AnyOf()', () => {
  class Card {
    @IsString() number: unknown;
    constructor(data: object) {
      Object.assign(this, data);
    }
  }
  class Other {
    @IsString() name: unknown;
  }

  it('removes what the alternative that passes refuses, and nothing for those that fail', async () => {
    class Payment {
      @AnyOf([[IsInstance(Other), ValidateNested()], ValidateNested(), IsObject()]) by: unknown;
      constructor(card: object) {
        this.by = new Card(card);
      }
    }
    for (const run of [validate, validateSync]) {
      const valid = new Payment({ number: '1', extra: 1 });
      const invalid = new Payment({ number: 5, extra: 1 });

      expect(await run(valid, { whitelist: true })).toEqual([]);
      expect(await run(invalid, { whitelist: true })).toEqual([]);
      expect(valid.by).toEqual(new Card({ number: '1' }));
      // The last alternative says nothing about the properties of the object.
      expect(invalid.by).toEqual(new Card({ number: 5, extra: 1 }));
    }
  });

  it('removes the same for an object that an earlier alternative has validated', async () => {
    class Wallet {
      @AnyOf([
        [IsArray(), ValidateNested({ each: true }), IsString({ each: true })],
        [IsArray(), ValidateNested({ each: true })],
      ])
      cards: unknown = [new Card({ number: '1', extra: 1 }), new Card({ number: '2', other: 1 })];
    }
    const wallet = new Wallet();

    expect(await validate(wallet, { whitelist: true })).toEqual([]);
    expect(wallet.cards).toEqual([new Card({ number: '1' }), new Card({ number: '2' })]);
  });

  it('leaves the removals of a union inside another one to the outer one', () => {
    class Holder {
      // The card passes the union inside, and then another rule of the alternative may refuse it.
      @AnyOf([[AnyOf([ValidateNested()]), IsInstance(Other)], IsObject()]) kept = new Card({ number: '1', extra: 1 });
      @AnyOf([[AnyOf([ValidateNested()]), IsInstance(Card)], IsObject()]) emptied = new Card({ number: '1', extra: 1 });
    }
    const holder = new Holder();

    expect(validateSync(holder, { whitelist: true })).toEqual([]);
    expect(holder.kept).toEqual(new Card({ number: '1', extra: 1 }));
    expect(holder.emptied).toEqual(new Card({ number: '1' }));
  });

  it('removes what is refused in the objects that an object holds, at every level', () => {
    class Folder {
      @AnyOf([ValidateNested()]) card = new Card({ number: '1', extra: 1 });
      @ValidateNested() plain = new Card({ number: '2', extra: 1 });
    }
    class Holder {
      @AnyOf([IsInt(), ValidateNested()]) folder = new Folder();
    }
    const holder = new Holder();

    expect(validateSync(holder, { whitelist: true })).toEqual([]);
    expect(holder.folder).toEqual({ card: { number: '1' }, plain: { number: '2' } });
  });

  it('removes the properties that @AllowIf() refuses, those of accessors included, and each once', () => {
    class Account {
      #plan: unknown = 'free';
      @AllowIf(() => false) @IsString() role: unknown = 'admin';
      @AllowIf(() => false) @IsString() get plan(): unknown {
        return this.#plan;
      }
      set plan(value: unknown) {
        this.#plan = value;
      }
    }
    const account = new Account();
    class Holder {
      // The same object twice, whose properties are removed once.
      @AnyOf([[IsArray(), ValidateNested({ each: true })]]) accounts: unknown = [account, account];
    }

    expect(validateSync(new Holder(), { whitelist: true })).toEqual([]);
    expect(account.plan).toBeUndefined();
    expect(Object.keys(account)).toEqual([]);
  });

  it('removes all that a client sent, however many the keys and whatever their names', () => {
    const card = new Card({ number: '1' });
    for (let index = 0; index < 200_000; index++) Reflect.set(card, `key${index}`, index);
    // As in an object that JSON.parse made, where the name is a key and no prototype.
    Object.defineProperty(card, '__proto__', { value: { polluted: true }, enumerable: true, configurable: true });
    class Holder {
      @AnyOf([[IsInstance(Other), ValidateNested()], ValidateNested()]) card: unknown = card;
    }

    expect(validateSync(new Holder(), { whitelist: true })).toEqual([]);
    expect(Object.keys(card)).toEqual(['number']);
    expect(Object.getPrototypeOf(card)).toBe(Card.prototype);
  });

  it('keeps the unknown properties where the whitelist option of @ValidateNested() is false', () => {
    const card = (): Card => new Card({ number: '1', extra: 1 });
    class Holder {
      @AnyOf([[ValidateNested({ whitelist: false }), IsInstance(Other)], ValidateNested()]) strict: unknown = card();
      @AnyOf([[ValidateNested(), IsInstance(Other)], ValidateNested({ whitelist: false })]) open: unknown = card();
    }
    const holder = new Holder();

    expect(validateSync(holder, { whitelist: true })).toEqual([]);
    expect(holder).toEqual({ strict: new Card({ number: '1' }), open: card() });
  });

  it('validates an object again where the whitelist holds in one of the alternatives only', async () => {
    class Holder {
      @AnyOf([ValidateNested(), [IsObject(), ValidateNested({ whitelist: false })]])
      card = new Card({ number: '1', extra: 1 });
    }

    expect(await errorsOf(() => new Holder(), { whitelist: true, forbidNonWhitelisted: true })).toEqual([]);
  });

  it('removes every property of an object of an unknown class that passes', () => {
    class Unknown {
      extra = 1;
    }
    class Holder {
      @AnyOf([ValidateNested(), IsInt()]) value: unknown = new Unknown();
    }
    const holder = new Holder();

    expect(validateSync(holder, { whitelist: true, forbidUnknownValues: false })).toEqual([]);
    expect(Object.keys(holder.value as object)).toEqual([]);
  });

  it('reports an unknown property with forbidNonWhitelisted, as the failure of the alternative', async () => {
    class Holder {
      @AnyOf([ValidateNested(), IsInt()]) card: unknown = new Card({ number: '1', extra: 1 });
    }
    const options = { whitelist: true, forbidNonWhitelisted: true };

    expect(failuresOf(await errorsOf(() => new Holder(), options))).toEqual(['card.extra: whitelistValidation']);
  });
});

describe('the limits of the validation and @AnyOf()', () => {
  it('validates all that an alternative looks into, unless stopAtFirstError says otherwise', async () => {
    class Item {
      @IsInt() @Min(5) id: unknown = 'x';
    }
    const items = AnyOf([IsInt(), [IsArray(), ValidateNested({ each: true })]]);

    expect(await errorsWith(items, [new Item(), new Item()])).toEqual([
      'value.0.id: isInt',
      'value.0.id: min',
      'value.1.id: isInt',
      'value.1.id: min',
    ]);
    expect(await errorsWith(items, [new Item(), new Item()], { stopAtFirstError: true })).toEqual([
      'value.0.id: isInt',
      'value.1.id: isInt',
    ]);
  });

  it('counts the failures of each alternative on their own, up to maxErrors, and those that stay', () => {
    const calls: unknown[] = [];
    const words = AnyOf([
      [IsArray(), IsString({ each: true })],
      [IsArray(), IsInt({ each: true })],
    ]);
    class Holder {
      // The strings before the first number would use up the limit, if the alternatives shared one count.
      @AnyOf([
        [IsArray(), IsInt({ each: true })],
        [IsArray(), IsString({ each: true })],
      ])
      words = ['a', 'b', 'c'];
      @AnyOf([IsInt(), [IsArray(), IsInt({ each: true })]]) numbers = ['a', 'b', 'c'];
      @ValidateBy({ name: 'refuse', validator: { validate: value => (calls.push(value), false) } }, { each: true })
      after = ['a', 'b', 'c'];
    }
    class Words {
      value = ['a', 'b', 'c', 1];
    }
    words(Words.prototype, 'value');

    expect(failuresOf(validateSync(new Words(), { maxErrors: 2 }))).toEqual(['value: anyOf']);
    expect(failuresOf(validateSync(new Holder(), { maxErrors: 4 }))).toEqual([
      'numbers.0: isInt',
      'numbers.1: isInt',
      'numbers.2: isInt',
      'after.0: refuse',
    ]);
    // The three numbers count, so that the validation stops at the first of the last ones.
    expect(calls).toEqual(['a']);
  });

  it('counts the values that failed in the objects of the alternative that was meant, and not the objects', () => {
    class Address {
      @IsInt() number = 'x';
      @IsInt() code = 'x';
    }
    class Person {
      @IsInt() age = 'x';
      @ValidateNested() address = new Address();
    }
    const calls: unknown[] = [];
    class Holder {
      @AnyOf([IsInt(), ValidateNested()]) person = new Person();
      @ValidateBy({ name: 'refuse', validator: { validate: value => (calls.push(value), false) } }, { each: true })
      after = ['a', 'b', 'c'];
    }

    expect(failuresOf(validateSync(new Holder(), { maxErrors: 4 }))).toEqual([
      'person.age: isInt',
      'person.address.number: isInt',
      'person.address.code: isInt',
      'after.0: refuse',
    ]);
    expect(calls).toEqual(['a']);
  });

  it('does not run an object rule on a value that maxErrors left unchecked in an alternative', async () => {
    const seen: unknown[] = [];
    @ValidateObject({ validate: object => (seen.push(object), true) }, { properties: ['words'] })
    class Holder {
      @AnyOf([IsInt(), [IsArray(), IsInt({ each: true })]]) words = ['a', 'b', 'c'];
    }

    expect(failuresOf(await errorsOf(() => new Holder(), { maxErrors: 1 }))).toEqual(['words.0: isInt']);
    expect(seen).toEqual([]);
  });

  it('counts the levels of an object where it is, not the unions around it', () => {
    class Node {
      @IsOptional() @AnyOf([ValidateNested(), IsInt()]) child: unknown;
      constructor(child?: unknown) {
        this.child = child;
      }
    }
    const three = new Node(new Node(new Node()));

    expect(validateSync(three, { maxDepth: 3 })).toEqual([]);
    expect(() => validateSync(three, { maxDepth: 2 })).toThrow(ValidationDepthExceededError);
  });

  /** A class that contains itself, in a property with the rules given. */
  function nodeClass(
    calls: unknown[],
    isAsync: boolean,
    rules: RuleDecorator[],
  ): new (id: unknown) => { child?: unknown } {
    class Node {
      @ValidateBy({
        name: 'counted',
        async: isAsync,
        validator: {
          validate: value => {
            calls.push(value);
            return isAsync ? Promise.resolve(value !== 'x') : value !== 'x';
          },
          defaultMessage: () => '$property must not be x',
        },
      })
      id: unknown;
      child?: unknown;

      constructor(id: unknown) {
        this.id = id;
      }
    }
    for (const rule of [IsOptional(), ...rules]) rule(Node.prototype, 'child');
    return Node;
  }

  describe.each<[string, RuleDecorator[], boolean?]>([
    ['two alternatives', [AnyOf([ValidateNested(), [IsObject(), ValidateNested()]])]],
    ['a union and @ValidateNested()', [ValidateNested(), AnyOf([ValidateNested(), IsString()])]],
    ['two unions', [AnyOf([ValidateNested(), IsString()]), AnyOf([IsInt(), ValidateNested()])]],
    ['two unions of unions', [AnyOf([AnyOf([ValidateNested()])]), AnyOf([AnyOf([ValidateNested()])])]],
    [
      'a union and @ValidateNested() of the items',
      [AnyOf([ValidateNested(), IsString()], { each: true }), ValidateNested({ each: true })],
      true,
    ],
  ])('for objects that hold one another, in %s', (_name, rules, isList = false) => {
    it.each([false, true])('run each rule once, and remove what is unknown (async: %s)', async isAsync => {
      const calls: unknown[] = [];
      const Node = nodeClass(calls, isAsync, rules);
      for (const last of ['x', 'ok']) {
        const nodes = Array.from({ length: 30 }, (_, level) =>
          Object.assign(new Node(level === 0 ? last : level), { evil: 1 }),
        );
        const root = nodes.reduce((child, node) => Object.assign(node, { child: isList ? [child] : child }));
        calls.length = 0;
        const errors = isAsync ? await validate(root, { whitelist: true }) : validateSync(root, { whitelist: true });

        // Twice at each level, the rules would run a billion times, and so would the walks that make the errors.
        expect(calls).toHaveLength(30);
        expect(messagesOf(errors)).toEqual(last === 'x' ? ['id must not be x'] : []);
        // An object that fails may keep what is unknown.
        expect(nodes.filter(node => last === 'ok' && 'evil' in node)).toEqual([]);
      }
    });
  });

  it('run each rule once, and remove what is unknown, for objects that many paths lead to', () => {
    const calls: unknown[] = [];
    const Node = nodeClass(calls, false, [AnyOf([ValidateNested()], { each: true })]);
    // Each of the two nodes of a level holds both nodes of the next one: millions of paths lead to the last ones.
    let below: object[] | undefined;
    for (let level = 0; level < 28; level++) {
      const child = below;
      below = ['left', 'right'].map(id => Object.assign(new Node(id), { evil: 1, child }));
    }
    class Holder {
      @AnyOf([ValidateNested()], { each: true }) nodes = below;
    }
    class Root {
      @AnyOf([ValidateNested()]) holder = new Holder();
    }

    expect(validateSync(new Root(), { whitelist: true })).toEqual([]);
    expect(calls).toHaveLength(56);
    expect(below?.filter(node => 'evil' in node)).toEqual([]);
  });

  it('run a rule once for an object that two others hold, each validated by a union', () => {
    const calls: unknown[] = [];
    const Leaf = nodeClass(calls, false, []);
    class Branch {
      @ValidateNested() leaf: unknown;
      constructor(leaf: unknown) {
        this.leaf = leaf;
      }
    }
    const leaf = new Leaf('leaf');
    class Tree {
      @AnyOf([ValidateNested()]) left = new Branch(leaf);
      @AnyOf([ValidateNested()]) right = new Branch(leaf);
    }
    class Holder {
      @AnyOf([ValidateNested()]) tree = new Tree();
    }

    expect(validateSync(new Holder())).toEqual([]);
    expect(calls).toEqual(['leaf']);
  });

  it('validates again an object that maxErrors left unchecked without a failure of its own', async () => {
    class Item {
      @IsInt({ each: true }) values = ['x'];
    }
    class Folder {
      @IsInt() id = 'x';
      @ValidateNested() item: Item;
      constructor(item: Item) {
        this.item = item;
      }
    }
    const item = new Item();
    class Holder {
      // The id of the folder uses up the limit of the first alternative, which leaves out the values of the item.
      @AnyOf([IsTuple([ValidateNested(), Allow()]), IsTuple([Allow(), ValidateNested()])])
      pair = [new Folder(item), item];
    }

    expect(failuresOf(await errorsOf(() => new Holder(), { maxErrors: 1 }))).toEqual(['pair: anyOf']);
  });

  it('validates again an object whose validation stopped at one that is above it no more', async () => {
    class Person {
      @IsString() name: unknown;
      @IsOptional() @ValidateNested() friend: unknown;
      constructor(name: unknown) {
        this.name = name;
      }
    }
    const first = new Person(5);
    const second = new Person('second');
    first.friend = second;
    second.friend = first;
    class Holder {
      // Under the first person, the second leads back to the first, whose failure is reported above it.
      @AnyOf([
        [IsTuple([ValidateNested(), Allow()]), IsArray()],
        [IsTuple([Allow(), ValidateNested()]), IsArray()],
      ])
      pair: unknown = [first, second];
    }

    expect(failuresOf(await errorsOf(() => new Holder()))).toEqual(['pair: anyOf']);
  });

  it('runs each rule once for objects that lead back to themselves and to those above them', () => {
    const calls: unknown[] = [];
    class Node {
      @ValidateBy({ name: 'counted', validator: { validate: value => (calls.push(value), value !== 'x') } })
      id: unknown;
      @IsOptional() @ValidateNested() parent: unknown;
      @ValidateNested({ each: true }) selves = [this];
      // The union inside shares what the one around it knows.
      @IsOptional() @AnyOf([AnyOf([ValidateNested()]), [IsObject(), ValidateNested()]]) child: unknown;
      constructor(id: unknown) {
        this.id = id;
      }
    }
    const root = new Node(0);
    let last = root;
    // Without any of the three, each level doubles the calls.
    for (let level = 1; level < 14; level++) {
      const child = new Node(level === 13 ? 'x' : level);
      child.parent = last;
      last.child = child;
      last = child;
    }

    expect(messagesOf(validateSync(root))).toEqual(['']);
    expect(calls).toHaveLength(14);
  });
});

describe.each([
  ['@AnyOf()', (list: unknown) => AnyOf([list as RuleList])],
  ['@IsTuple()', (list: unknown) => IsTuple([list as RuleList])],
  ['@ValidateEach()', (list: unknown) => ValidateEach(list as RuleList)],
])('the definition of %s', (name, make) => {
  const takes = new TypeError(`${name} takes decorators, such as IsString(), or non-empty lists of them.`);

  it('takes decorators, and lists that are not empty', () => {
    for (const list of [[], undefined, null, 'x', [undefined], [IsString(), 'x'], { 0: IsString() }]) {
      expect(() => make(list)).toThrow(takes);
    }
  });

  it('refuses a decorator that adds no rule, such as one that is not called', () => {
    const error = new TypeError(`${name} got a decorator that adds no rule: call it, as in IsString().`);
    const other = (): void => undefined;

    expect(() => make([IsString])).toThrow(error);
    expect(() => make([IsString(), other])).toThrow(error);
  });

  it('refuses the options that belong to itself', () => {
    const error = new TypeError(`The rules inside ${name} take no groups and no always: give them to ${name} itself.`);

    expect(() => make(IsString({ groups: ['x'] }))).toThrow(error);
    expect(() => make([IsArray(), IsString({ always: false })])).toThrow(error);
  });

  it('refuses the decorators that are about the property', () => {
    expect(() => make([ValidatePromise(), IsString()])).toThrow(
      new TypeError(`@ValidatePromise() goes next to ${name}, not inside it.`),
    );
    expect(() => make([AllowIf(() => true), IsString()])).toThrow(
      new TypeError(`@AllowIf() goes next to ${name}, not inside it.`),
    );
  });

  it('refuses a list with nothing but conditions, which Allow() says', () => {
    expect(() => make([IsOptional(), ValidateIf(() => true)])).toThrow(
      new TypeError(
        `${name} got a list with nothing but conditions, which any value passes: add a rule, or say so with Allow().`,
      ),
    );
    expect(() => make([IsOptional(), Allow()])).not.toThrow();
  });

  it('keeps no rule of a list, whether it is read or throws', () => {
    const targets = getMetadataStorage().getTargets();
    const broken = (target: object, propertyKey: string): void => {
      IsString()(target, propertyKey);
      throw new Error('A broken decorator.');
    };

    make([IsString(), IsInt({ each: true })]);
    expect(() => make([IsString(), broken])).toThrow('A broken decorator.');
    expect(() => make([IsString(), []])).toThrow(takes);
    expect(getMetadataStorage().getTargets()).toEqual(targets);
  });

  it('takes custom decorators, built on ValidateBy or on registerDecorator, and those of several rules', () => {
    const isShort = (target: object, propertyKey: string): void => {
      IsString()(target, propertyKey);
      MaxLength(3)(target, propertyKey);
    };
    const isLower = (target: object, propertyName: string): void => {
      registerDecorator({
        name: 'isLower',
        target: target.constructor,
        propertyName,
        validator: { validate: value => value === String(value).toLowerCase(), defaultMessage: () => 'not lower' },
      });
    };
    class Holder {
      value: unknown;
      constructor(value: unknown) {
        this.value = value;
      }
    }
    make([isShort, isLower])(Holder.prototype, 'value');
    const valueOf = (item: unknown): unknown => (name === '@AnyOf()' ? item : [item]);

    expect(validateSync(new Holder(valueOf('abc')))).toEqual([]);
    expect(validateSync(new Holder(valueOf('ABC')))).toHaveLength(1);
    expect(validateSync(new Holder(valueOf('abcd')))).toHaveLength(1);
  });
});

describe.each([
  ['@AnyOf()', AnyOf],
  ['@IsTuple()', IsTuple],
])('the lists of %s', (name, make) => {
  it('are at least one', () => {
    const error = new TypeError(`${name} takes decorators, such as IsString(), or non-empty lists of them.`);

    for (const lists of [[], undefined, IsString()]) expect(() => make(lists as RuleList[])).toThrow(error);
  });
});
