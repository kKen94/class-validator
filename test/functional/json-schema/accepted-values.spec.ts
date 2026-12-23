import {
  type ClassTransformOptions,
  Discriminator,
  DiscriminatorError,
  Exclude,
  Expose,
  Type,
  defaultMetadataStorage,
  instanceToPlain,
  plainToInstance,
  snakeCaseNaming,
} from '@kken94/class-transformer';
import * as fc from 'fast-check';
import {
  Allow,
  AnyOf,
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsDefined,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNullable,
  IsOptional,
  IsString,
  IsTuple,
  IsUndefinable,
  MaxLength,
  MinLength,
  ValidateEach,
  ValidateNested,
  validateSync,
} from '../../../src';
import type { MemberDecorator, ValidationOptions } from '../../../src';
import { targetConstructorToSchema } from '../../../src/json-schema';
import { meets } from '../../fixtures/schema-acceptance';

// A schema must accept what the validation accepts, and refuse what it refuses. fast-check draws the rules and the values.

describe('the schema of a composition of @AnyOf(), @IsTuple() and @ValidateEach()', () => {
  type Each = Exclude<ValidationOptions['each'], undefined>;

  /** The rules that hold no other, with values that some of them accept. */
  const RULES = {
    isString: { decorate: IsString, values: ['a', 'abc'] },
    minLength: { decorate: (options: ValidationOptions) => MinLength(2, options), values: ['ab'] },
    isInt: { decorate: IsInt, values: [1] },
    isBoolean: { decorate: IsBoolean, values: [true] },
    isIn: { decorate: (options: ValidationOptions) => IsIn(['a', 1, null], options), values: ['a', null] },
    isNotEmpty: { decorate: IsNotEmpty, values: ['a', 0] },
    isDefined: { decorate: IsDefined, values: ['a'] },
    isArray: { decorate: IsArray, values: [[], ['a']] },
    validateNested: { decorate: ValidateNested, values: [{}] },
  };
  /** The conditions, which hold for the rules next to them. */
  const CONDITIONS = { isOptional: IsOptional, isNullable: IsNullable, isUndefinable: IsUndefinable };

  interface Rule {
    name: 'anyOf' | 'isTuple' | 'validateEach' | keyof typeof RULES;
    each: Each;
    lists: List[];
  }
  interface List {
    rules: Rule[];
    condition: { name: keyof typeof CONDITIONS; each: Each } | undefined;
  }

  const keysOf = <T extends object>(object: T): (keyof T)[] => Object.keys(object) as (keyof T)[];
  const eachOf = fc.constantFrom<Each>(false, false, false, true, 'record');
  const simple: fc.Arbitrary<Rule> = fc.record({
    name: fc.constantFrom(...keysOf(RULES)),
    each: eachOf,
    lists: fc.constant([]),
  });
  const listOf = (depth: number): fc.Arbitrary<List> =>
    fc.record({
      rules: fc.array(ruleOf(depth), { minLength: 1, maxLength: 2 }),
      condition: fc.option(fc.record({ name: fc.constantFrom(...keysOf(CONDITIONS)), each: eachOf }), {
        nil: undefined,
      }),
    });
  function ruleOf(depth: number): fc.Arbitrary<Rule> {
    if (depth === 0) return simple;
    const lists = fc.array(listOf(depth - 1), { minLength: 1, maxLength: 3 });
    return fc.oneof(
      simple,
      fc.record({ name: fc.constantFrom('anyOf' as const, 'isTuple' as const), each: eachOf, lists }),
      fc.record({
        name: fc.constant('validateEach' as const),
        each: fc.constantFrom<Each>(true, 'record'),
        lists: listOf(depth - 1).map(list => [list]),
      }),
    );
  }

  const decoratorsOf = ({ rules, condition }: List): MemberDecorator[] => [
    ...rules.map(decoratorOf),
    ...(condition === undefined ? [] : [CONDITIONS[condition.name]({ each: condition.each })]),
  ];
  function decoratorOf({ name, each, lists }: Rule): MemberDecorator {
    const options = { each };
    if (name === 'validateEach') {
      return ValidateEach(lists.flatMap(decoratorsOf), each === 'record' ? { each } : undefined);
    }
    if (name === 'anyOf') return AnyOf(lists.map(decoratorsOf), options);
    if (name === 'isTuple') return IsTuple(lists.map(decoratorsOf), options);
    return RULES[name].decorate(options);
  }

  const anything = fc.constantFrom<unknown>(null, 'a', 1, true, '', [], ['a', 1], {}, { k0: 'a' }, [['a']]);
  /** Values that have a chance to meet a rule, since almost every value drawn at random fails. */
  function valueOf({ name, each, lists }: Rule): fc.Arbitrary<unknown> {
    const own =
      name === 'isTuple'
        ? fc.tuple(...lists.map(valueOfList)).chain(items => fc.subarray(items, { minLength: items.length - 1 }))
        : lists.length > 0
          ? fc.oneof(...lists.map(valueOfList))
          : fc.constantFrom<unknown>(...(name in RULES ? RULES[name as keyof typeof RULES].values : []));
    if (each === false) return own;
    const items = fc.array(own, { maxLength: 2 });
    return each === true
      ? items
      : items.map(list => Object.fromEntries(list.map((item, index) => [`k${index}`, item])));
  }
  const valueOfList = ({ rules }: List): fc.Arbitrary<unknown> =>
    fc.oneof({ weight: 5, arbitrary: fc.oneof(...rules.map(valueOf)) }, { weight: 1, arbitrary: anything });

  it('accepts what the validation accepts, and nothing else', () => {
    const answers = { true: 0, false: 0 };
    const drawn = listOf(3).chain(list => fc.tuple(fc.constant(list), fc.array(valueOfList(list), { minLength: 4 })));

    fc.assert(
      fc.property(drawn, ([list, values]) => {
        const [first = Allow(), second = Allow(), third = Allow()] = decoratorsOf(list);
        class Holder {
          @first @second @third value?: unknown;
        }
        const schema = targetConstructorToSchema(Holder);

        for (const body of [{}, ...values.map(value => ({ value }))]) {
          const isValid = validateSync(Object.assign(new Holder(), body), { forbidUnknownValues: false }).length === 0;
          answers[`${isValid}`]++;
          expect([body, meets(schema, body)]).toEqual([body, isValid]);
        }
      }),
      { numRuns: 400 },
    );

    // The comparison says something only when both answers are frequent.
    expect(answers.true).toBeGreaterThan(200);
    expect(answers.false).toBeGreaterThan(200);
  });
});

describe('the schemas of classes that class-transformer decorates too', () => {
  // More of the values are right than wrong, so that many bodies pass.
  const animals = fc.record(
    {
      kind: fc.constantFrom('cat', 'cat', 'dog', 'dog', 'fox', null),
      name: fc.constantFrom<unknown>('Tom', 'Tom', 'Tom', 1),
      lives: fc.constantFrom<unknown>(9, 9, 9, 'nine'),
    },
    { requiredKeys: ['name'] },
  );

  /** A class with values for the bodies that it is made from. */
  interface Case {
    readonly name: string;
    readonly cls: new () => object;
    readonly bodies: fc.Arbitrary<object>;
    readonly options?: ClassTransformOptions;
    /** Whether the schema of the input accepts more than the validation: it cannot say what a function decides. */
    readonly isLoose?: boolean;
    /** Whether instanceToPlain refuses to write the class. */
    readonly isInputOnly?: boolean;
  }
  const cases: Case[] = [];

  /** The classes of a hierarchy whose discriminator is `kind`. */
  function hierarchy(hasFallback: boolean) {
    @Discriminator({
      property: 'kind',
      subTypes: () => [
        { name: 'cat', value: Cat },
        { name: 'dog', value: Dog },
      ],
      ...(hasFallback ? { fallback: () => Other } : {}),
    })
    abstract class Animal {
      @IsString() name: string;
    }
    class Cat extends Animal {
      @IsInt() lives: number;
    }
    class Dog extends Animal {}
    class Other extends Animal {
      @IsOptional() @IsInt() lives?: number;
    }
    return { Animal, Cat };
  }

  for (const hasFallback of [false, true]) {
    const { Animal, Cat } = hierarchy(hasFallback);
    class Owner {
      @ValidateNested() @Type(() => Animal) pet: object;
      @IsOptional() @ValidateNested() @Type(() => Cat) cat?: object;
    }
    cases.push({
      name: hasFallback ? 'a discriminator with a fallback' : 'a discriminator, and a subtype by itself',
      cls: Owner,
      bodies: fc.record({ pet: animals, cat: animals }, { requiredKeys: [] }),
    });
  }

  const texts = fc.constantFrom<unknown>('a', 'abc', 'abc', 'abcdef', 1, null);

  class Search {
    @IsString() @MinLength(2) @Expose({ name: 'q' }) firstText: string;
    @IsOptional() @IsString() @MaxLength(5) @Expose({ name: 'q' }) otherText?: string;
    @IsString() sortBy: string;
  }
  cases.push({
    name: 'two properties with one name, and a naming policy',
    cls: Search,
    options: { namingPolicy: snakeCaseNaming },
    bodies: fc.record({ q: texts, sort_by: texts }, { requiredKeys: [] }),
  });

  class Order {
    @IsString() @Expose({ path: ['customer', 'name'] }) customerName: string;
    @IsOptional() @IsString() @Expose({ path: ['customer', 'note'] }) note?: string;
  }
  const customers = fc.record({ name: texts, note: texts }, { requiredKeys: [] });
  cases.push({
    name: 'two paths through one object',
    cls: Order,
    bodies: fc.record({ customer: customers }, { requiredKeys: [] }),
  });

  class Contact {
    @IsString() @MinLength(2) @Expose({ path: ['customer', 'name'] }) shown: string;
    @IsOptional() @MaxLength(5) @Expose({ path: ['customer', 'name'] }) printed?: string;
  }
  cases.push({
    name: 'two properties at one path',
    cls: Contact,
    isInputOnly: true,
    bodies: fc.record({ customer: customers }, { requiredKeys: [] }),
  });

  class User {
    @IsString() name: string;
    @IsString() @Exclude({ if: ({ obj }) => obj.name === 'a', toPlainOnly: true }) email: string;
    @IsString() @Expose({ name: 'label' }) title: string;
    // Written over the title, but where the condition leaves it out.
    @IsOptional()
    @IsInt()
    @Expose({ name: 'label', toPlainOnly: true })
    @Exclude({ if: ({ obj }) => obj.name === 'a' })
    rank = 1;
  }
  cases.push({
    name: 'a condition on a property',
    cls: User,
    bodies: fc.record({ name: texts, email: texts, label: texts }, { requiredKeys: [] }),
  });

  class Profile {
    @IsString() name: string;
    @IsNullable() @IsString() nickname: string | null;
    @IsOptional() @IsString() bio?: string;
    @IsUndefinable() @IsString() city?: string;
    @AnyOf([IsInt(), [IsNullable(), IsString()]]) code: unknown;
    @ValidateEach([IsNullable(), IsString()]) @ArrayNotEmpty() links: (string | null)[];
  }
  cases.push({
    name: 'null left out, with exposeNullFields: false',
    cls: Profile,
    options: { exposeNullFields: false },
    bodies: fc.record(
      { name: texts, nickname: texts, bio: texts, city: texts, code: texts, links: fc.array(texts, { maxLength: 2 }) },
      { requiredKeys: ['name', 'links'] },
    ),
  });

  class Circle {
    @IsInt() radius: number;
  }
  class Square {
    @IsInt() side: number;
  }
  class Drawing {
    @ValidateNested() @Type(({ object }) => (object.isRound === true ? Circle : Square)) shape: object;
  }
  cases.push({
    name: 'a type function that reads the value',
    cls: Drawing,
    isLoose: true,
    bodies: fc.record(
      { isRound: fc.boolean(), shape: fc.constantFrom<unknown>({ radius: 1 }, { side: 1 }, {}, 'round', null) },
      { requiredKeys: [] },
    ),
  });

  /** The instance that a body makes, when the validation accepts it; undefined when it, or a discriminator, refuses it. */
  function accepted({ cls, options }: Case, body: object): object | undefined {
    try {
      const instance = plainToInstance(cls, structuredClone(body), options);
      return validateSync(instance).length === 0 ? instance : undefined;
    } catch (error) {
      if (error instanceof DiscriminatorError) return undefined;
      throw error;
    }
  }

  const schemaOf = ({ cls, options = {} }: Case, direction: 'input' | 'output') =>
    targetConstructorToSchema(cls, {
      classTransformerMetadataStorage: defaultMetadataStorage,
      classTransformerOptions: options,
      direction,
    });

  it.each(cases)('accept for the input what plainToInstance and the validation accept: $name', given => {
    const schema = schemaOf(given, 'input');
    let count = 0;

    fc.assert(
      fc.property(given.bodies, body => {
        const isValid = accepted(given, body) !== undefined;
        if (isValid) count++;
        const meetsSchema = meets(schema, body);
        expect([body, meetsSchema]).toEqual([body, isValid || (given.isLoose === true && meetsSchema)]);
      }),
      { numRuns: 400 },
    );
    expect(count).toBeGreaterThan(0);
  });

  it.each(cases.filter(({ isInputOnly }) => isInputOnly !== true))(
    'accept for the output what instanceToPlain writes: $name',
    given => {
      const schema = schemaOf(given, 'output');
      let count = 0;

      fc.assert(
        fc.property(given.bodies, body => {
          // Made with the nulls of the body, which exposeNullFields: false leaves out of what is written.
          const instance = accepted({ ...given, options: { ...given.options, exposeNullFields: true } }, body);
          if (instance === undefined) return;
          count++;
          const written: unknown = JSON.parse(JSON.stringify(instanceToPlain(instance, given.options)));
          expect([written, meets(schema, written)]).toEqual([written, true]);
        }),
        { numRuns: 400 },
      );
      expect(count).toBeGreaterThan(0);
    },
  );
});
