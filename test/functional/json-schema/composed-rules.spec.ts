import { Type, defaultMetadataStorage } from '@kken94/class-transformer';
import {
  AnyOf,
  ArrayMaxSize,
  Equals,
  IsBigInt,
  IsBoolean,
  IsDefined,
  IsEmail,
  IsInstance,
  IsInt,
  IsNotEmpty,
  IsNullable,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsTuple,
  IsUndefinable,
  MaxLength,
  Min,
  MinLength,
  ValidateBy,
  ValidateEach,
  ValidateNested,
  ValidateObject,
  validateSync,
} from '../../../src';
import type { AnyClass } from '../../../src';
import { JSONSchema, defaultConverters, targetConstructorToSchema } from '../../../src/json-schema';
import type { JsonSchema, JsonSchemaOptions, SchemaConverter } from '../../../src/json-schema';

/** The schema of a class, as the storage of class-transformer says that its plain objects are. */
function schemaOf(target: AnyClass, options: JsonSchemaOptions = {}): JsonSchema {
  return targetConstructorToSchema(target, { classTransformerMetadataStorage: defaultMetadataStorage, ...options });
}

describe('the schema of @AnyOf()', () => {
  it('has the schema of each alternative, whose rules are joined', () => {
    class Contact {
      @AnyOf([IsEmail(), [IsString(), MinLength(3), MaxLength(5)], IsInt()]) value: unknown;
    }

    expect(schemaOf(Contact)).toMatchObject({
      properties: {
        value: {
          anyOf: [
            { type: 'string', format: 'email' },
            { type: 'string', minLength: 3, maxLength: 5 },
            { type: 'integer' },
          ],
        },
      },
      required: ['value'],
    });
  });

  it('joins the other rules of the property', () => {
    class Named {
      @IsString() @AnyOf([MinLength(3), Equals('')]) value: string;
    }

    expect(schemaOf(Named).properties?.value).toEqual({
      type: 'string',
      anyOf: [
        { type: 'string', minLength: 3 },
        { type: 'string', const: '' },
      ],
    });
  });

  it('is required when no alternative takes a missing value, and lets null in where one does', () => {
    class Settings {
      @AnyOf([IsString(), IsInt()]) both: unknown;
      @AnyOf([[IsOptional(), IsString()], IsInt()]) optional: unknown;
      @AnyOf([[IsUndefinable(), IsString()], IsInt()]) undefinable: unknown;
      @AnyOf([[IsNullable(), IsString()], IsInt()]) nullable: unknown;
      @IsOptional() @AnyOf([IsString(), IsInt()]) skipped: unknown;
      @AnyOf([Equals(undefined), IsInt()]) equal: unknown;
    }
    const schema = schemaOf(Settings);

    expect(schema.required).toEqual(['both', 'nullable']);
    expect(schema.properties).toMatchObject({
      optional: { anyOf: [{ type: ['string', 'null'] }, { type: 'integer' }] },
      undefinable: { anyOf: [{ type: 'string' }, { type: 'integer' }] },
      nullable: { anyOf: [{ type: ['string', 'null'] }, { type: 'integer' }] },
      skipped: { anyOf: [{ type: 'string' }, { type: 'integer' }, { type: 'null' }] },
    });
  });

  it('describes the items with each, and the collections of an alternative', () => {
    class Mixed {
      @AnyOf([IsString(), IsInt()], { each: true }) list: unknown[];
      @AnyOf([IsString(), IsInt()], { each: 'record' }) record: Record<string, unknown>;
      @AnyOf([IsString(), IsString({ each: true })]) oneOrMore: string | string[];
    }

    expect(schemaOf(Mixed).properties).toEqual({
      list: { type: 'array', items: { anyOf: [{ type: 'string' }, { type: 'integer' }] } },
      record: { type: 'object', additionalProperties: { anyOf: [{ type: 'string' }, { type: 'integer' }] } },
      oneOrMore: { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] },
    });
  });

  it('references the class that @IsInstance() names next to @ValidateNested()', () => {
    class Card {
      @IsString() number: string;
    }
    class Transfer {
      @IsString() iban: string;
    }
    class Payment {
      @AnyOf([
        [IsInstance(Card), ValidateNested()],
        [IsInstance(Transfer), ValidateNested()],
      ])
      method: Card | Transfer;

      @AnyOf([[IsInstance(Card, { each: true }), ValidateNested({ each: true })], IsString()])
      cards: Card[] | string;

      // Outside a list, the two rules are joined as any others: the type of the property is not known.
      @IsInstance(Card) @ValidateNested() card: Card;
    }

    expect(schemaOf(Payment).properties).toEqual({
      method: { anyOf: [{ $ref: '#/$defs/Card' }, { $ref: '#/$defs/Transfer' }] },
      cards: { anyOf: [{ type: 'array', items: { $ref: '#/$defs/Card' } }, { type: 'string' }] },
      card: { $ref: '#/$defs/Card', type: 'object' },
    });
  });

  it('keeps the @ValidateNested() of the items next to the @IsInstance() of their collection', () => {
    class Party {
      @AnyOf([[IsInstance(Set), ValidateNested({ each: true })], IsString()]) guests: unknown;
    }

    expect(schemaOf(Party).properties?.guests).toEqual({
      anyOf: [{ type: 'array', uniqueItems: true, items: { type: 'object' } }, { type: 'string' }],
    });
  });

  it('describes the collection of an alternative by the type of the property', () => {
    class Entry {
      @IsString() text: string;
    }
    class Dictionary {
      @AnyOf([IsString(), ValidateNested({ each: true })]) @Type(() => Entry, { collection: Map }) entries: unknown;
      @AnyOf([IsString(), IsInt({ each: true })]) @Type(() => Number, { collection: Set }) numbers: unknown;
    }

    expect(schemaOf(Dictionary).properties).toEqual({
      entries: { anyOf: [{ type: 'string' }, { type: 'object', additionalProperties: { $ref: '#/$defs/Entry' } }] },
      numbers: { anyOf: [{ type: 'string' }, { type: 'array', uniqueItems: true, items: { type: 'integer' } }] },
    });
  });

  it('lets null in once, where the options let the property be null, and never where they do not', () => {
    class Code {
      @AnyOf([[IsNullable(), IsString()], IsInt()]) code: unknown;
    }
    const alternatives = [{ type: 'string' }, { type: 'integer' }];

    expect(schemaOf(Code, { skipMissingProperties: true }).properties?.code).toEqual({
      anyOf: [{ type: ['string', 'null'] }, { type: 'integer' }, { type: 'null' }],
    });
    // class-transformer leaves a null out of the objects that it writes, whatever the alternatives accept.
    const classTransformerOptions = { exposeNullFields: false };
    expect(schemaOf(Code, { classTransformerOptions, direction: 'output' }).properties?.code).toEqual({
      anyOf: alternatives,
    });
  });

  it('describes the nested object of an alternative by the type of the property', () => {
    class Address {
      @IsString() city: string;
    }
    class Person {
      @AnyOf([IsString(), ValidateNested()]) @Type(() => Address) address: string | Address;
    }

    expect(schemaOf(Person).properties?.address).toEqual({
      anyOf: [{ type: 'string' }, { $ref: '#/$defs/Address' }],
    });
    // Without the storage, it is any object.
    expect(targetConstructorToSchema(Person).properties?.address).toEqual({
      anyOf: [{ type: 'string' }, { type: 'object' }],
    });
  });

  it('keeps the limits of a number away from the alternative of a bigint only', () => {
    class Money {
      @AnyOf([
        [IsBigInt(), IsPositive()],
        [IsNumber(), Min(1)],
      ])
      amount: number | bigint;
    }

    expect(schemaOf(Money).properties?.amount).toEqual({
      anyOf: [
        { type: 'string', pattern: expect.any(String) as string },
        { type: 'number', minimum: 1 },
      ],
    });
  });
});

describe('the schema of @IsTuple()', () => {
  it('describes each position, asks for those that must be there, and takes no more', () => {
    class Places {
      @IsTuple([IsNumber(), IsNumber()]) point: [number, number];
      @IsTuple([IsString(), [IsOptional(), IsInt()]]) optionalLast: [string, number?];
      @IsTuple([[IsOptional(), IsInt()], IsString()]) optionalFirst: [number | undefined, string];
      @IsTuple([[IsOptional(), IsInt()]]) allOptional: [number?];
    }
    const schema = schemaOf(Places);

    expect(schema.properties).toEqual({
      point: { type: 'array', prefixItems: [{ type: 'number' }, { type: 'number' }], items: false, minItems: 2 },
      optionalLast: {
        type: 'array',
        prefixItems: [{ type: 'string' }, { type: ['integer', 'null'] }],
        items: false,
        minItems: 1,
      },
      // An array has no holes in JSON: the last required position asks for those before it.
      optionalFirst: {
        type: 'array',
        prefixItems: [{ type: ['integer', 'null'] }, { type: 'string' }],
        items: false,
        minItems: 2,
      },
      allOptional: { type: 'array', prefixItems: [{ type: ['integer', 'null'] }], items: false },
    });
    expect(schema.required).toEqual(['point', 'optionalLast', 'optionalFirst', 'allOptional']);
  });

  it('describes a list of tuples, a tuple of lists and a tuple in a tuple', () => {
    class Shapes {
      @IsTuple([IsInt(), IsInt()], { each: true }) path: [number, number][];
      @IsTuple([IsString({ each: true }), IsTuple([IsBoolean()])]) nested: [string[], [boolean]];
    }

    expect(schemaOf(Shapes).properties).toEqual({
      path: {
        type: 'array',
        items: { type: 'array', prefixItems: [{ type: 'integer' }, { type: 'integer' }], items: false, minItems: 2 },
      },
      nested: {
        type: 'array',
        prefixItems: [
          { type: 'array', items: { type: 'string' } },
          { type: 'array', prefixItems: [{ type: 'boolean' }], items: false, minItems: 1 },
        ],
        items: false,
        minItems: 2,
      },
    });
  });

  it('gives each position what the rules of all the items say too', () => {
    class Pair {
      @IsTuple([IsString(), IsInt()]) @IsDefined({ each: true }) @ArrayMaxSize(2) pair: [string, number];
      @IsTuple([IsString(), IsString()]) @MaxLength(3, { each: true }) codes: [string, string];
    }

    expect(schemaOf(Pair).properties).toEqual({
      pair: {
        type: 'array',
        prefixItems: [
          { type: 'string', not: { type: 'null' } },
          { type: 'integer', not: { type: 'null' } },
        ],
        items: false,
        minItems: 2,
        maxItems: 2,
      },
      codes: {
        type: 'array',
        prefixItems: [
          { type: 'string', maxLength: 3 },
          { type: 'string', maxLength: 3 },
        ],
        items: false,
        minItems: 2,
      },
    });
  });
});

describe('the schema of @ValidateEach()', () => {
  it('describes the lists of lists and of records that its rules are about', () => {
    class Grid {
      @ValidateEach([IsInt({ each: true }), ArrayMaxSize(3)]) rows: number[][];
      @ValidateEach([IsInt({ each: 'record' })]) scores: Record<string, number>[];
      @ValidateEach([IsString({ each: true })], { each: 'record' }) tags: Record<string, string[]>;
      @ValidateEach([ValidateEach([IsInt({ each: true })])]) cube: number[][][];
    }

    expect(schemaOf(Grid)).toMatchObject({
      properties: {
        rows: { type: 'array', items: { type: 'array', items: { type: 'integer' }, maxItems: 3 } },
        scores: { type: 'array', items: { type: 'object', additionalProperties: { type: 'integer' } } },
        tags: { type: 'object', additionalProperties: { type: 'array', items: { type: 'string' } } },
        cube: { type: 'array', items: { type: 'array', items: { type: 'array', items: { type: 'integer' } } } },
      },
      required: ['rows', 'scores', 'tags', 'cube'],
    });
  });

  it('joins its rules with the others of the items, whose conditions skip them', () => {
    class Names {
      @ValidateEach([IsString(), MinLength(2)]) @MaxLength(9, { each: true }) list: string[];
      @IsNullable({ each: true }) @ValidateEach([IsString()]) nullable: (string | null)[];
      @ValidateEach([IsNullable(), IsString()]) inside: (string | null)[];
      @ValidateEach([IsNullable(), IsString()]) @MaxLength(9, { each: true }) both: (string | null)[];
    }

    expect(schemaOf(Names).properties).toEqual({
      list: { type: 'array', items: { type: 'string', minLength: 2, maxLength: 9 } },
      nullable: { type: 'array', items: { type: ['string', 'null'] } },
      inside: { type: 'array', items: { type: ['string', 'null'] } },
      both: { type: 'array', items: { type: ['string', 'null'], maxLength: 9 } },
    });
    const names = Object.assign(new Names(), { list: ['ab'], nullable: [null], inside: [null], both: [null] });
    expect(validateSync(names)).toEqual([]);
  });

  it('references the class of the items of the inner lists', () => {
    class Cell {
      @IsInt() value: number;
    }
    class Board {
      @ValidateEach([IsInstance(Cell, { each: true }), ValidateNested({ each: true })]) rows: Cell[][];
    }

    expect(schemaOf(Board).properties?.rows).toEqual({
      type: 'array',
      items: { type: 'array', items: { $ref: '#/$defs/Cell' } },
    });
  });
});

describe('@IsInstance() in the schemas', () => {
  class ObjectId {
    id = 'a1';
  }

  it('says nothing of a class without rules, whose plain form is not known', () => {
    class Item {
      @IsInstance(ObjectId) id: ObjectId;
      @IsInstance(ObjectId, { each: true }) others: ObjectId[];
      @IsOptional() @IsInstance(ObjectId) parent?: ObjectId;
    }

    expect(schemaOf(Item)).toMatchObject({
      properties: { id: {}, others: { type: 'array' }, parent: {} },
      required: ['id', 'others'],
    });
    expect(schemaOf(Item).properties?.id).toEqual({});
  });

  it('references a class that has only rules about its objects', () => {
    @ValidateObject({ validate: (range: Range) => range.start < range.end })
    class Range {
      start = 1;
      end = 2;
    }
    class Booking {
      @IsInstance(Range) range: Range;
    }

    expect(schemaOf(Booking).properties).toEqual({ range: { $ref: '#/$defs/Range' } });
  });

  it('takes the schema that @JSONSchema() gives, on the property or on the class', () => {
    @JSONSchema({ type: 'string' })
    class Decimal {
      digits = '1.50';
    }
    class Price {
      @IsInstance(ObjectId) @JSONSchema(() => ({ type: 'string' })) id: ObjectId;
      @IsInstance(Decimal) amount: Decimal;
    }
    const schema = schemaOf(Price);

    expect(schema.properties).toEqual({ id: { type: 'string' }, amount: { $ref: '#/$defs/Decimal' } });
    expect(schema.$defs?.Decimal).toMatchObject({ type: 'string' });
  });

  it('references a class whose rules are of other groups than those described', () => {
    class Draft {
      @IsString({ groups: ['draft'] }) text: string;
    }
    class Document {
      @IsInstance(Draft, { always: true }) draft: Draft;
    }

    expect(schemaOf(Document, { groups: ['final'] }).properties).toEqual({ draft: { $ref: '#/$defs/Draft' } });
  });
});

describe('the converters of an application for rules made of lists', () => {
  it('get the schema of each list and whether it needs a value from listsOf', () => {
    class Value {
      @AnyOf([IsString(), [IsOptional(), IsInt()]]) one: unknown;
      @ValidateEach([IsString()]) each: unknown[];
      @IsNotEmpty() plain: unknown;
    }
    const received: unknown[] = [];
    const converter: SchemaConverter = (rule, _, context) => {
      received.push([rule.name, rule.each, context.listsOf(rule)]);
      return { title: rule.name ?? '' };
    };
    const schema = schemaOf(Value, {
      additionalConverters: { anyOf: converter, validateEach: converter, isNotEmpty: converter },
    });

    expect(received).toEqual([
      [
        'anyOf',
        false,
        [
          { schema: { type: 'string' }, required: true },
          { schema: { type: ['integer', 'null'] }, required: false },
        ],
      ],
      ['validateEach', true, [{ schema: { type: 'string' }, required: true }]],
      ['isNotEmpty', false, []],
    ]);
    expect(schema.properties).toEqual({
      one: { title: 'anyOf' },
      each: { type: 'array', items: { title: 'validateEach' } },
      plain: { title: 'isNotEmpty' },
    });
  });

  it('get the rules of an alternative as rules of the property, and those of positions and items with each: true', () => {
    class Value {
      @AnyOf([IsString()]) alternative: unknown;
      @AnyOf([IsString()], { each: true }) alternativeOfItems: unknown;
      @IsTuple([IsString()]) position: unknown;
      @ValidateEach([IsString()]) item: unknown;
    }
    const received: unknown[] = [];
    const isString: SchemaConverter = rule => {
      received.push([rule.propertyName, rule.each]);
      return { type: 'string' };
    };
    schemaOf(Value, { additionalConverters: { isString } });

    expect(received).toEqual([
      ['alternative', false],
      ['alternativeOfItems', true],
      ['position', true],
      ['item', true],
    ]);
  });

  it('can add to what the default converters give', () => {
    const titled =
      (name: 'anyOf' | 'isTuple' | 'validateEach'): SchemaConverter =>
      (rule, options, context) => {
        const converter = defaultConverters[name];
        return { ...(typeof converter === 'function' ? converter(rule, options, context) : converter), title: name };
      };
    class Value {
      @AnyOf([IsString(), IsInt()]) one: unknown;
      @IsTuple([IsString()]) tuple: unknown;
      @ValidateEach([IsString(), MinLength(2)]) each: unknown[];
    }
    const additionalConverters = {
      anyOf: titled('anyOf'),
      isTuple: titled('isTuple'),
      validateEach: titled('validateEach'),
    };

    expect(schemaOf(Value, { additionalConverters }).properties).toEqual({
      one: { title: 'anyOf', anyOf: [{ type: 'string' }, { type: 'integer' }] },
      tuple: { title: 'isTuple', type: 'array', prefixItems: [{ type: 'string' }], items: false, minItems: 1 },
      each: { type: 'array', items: { title: 'validateEach', type: 'string', minLength: 2 } },
    });
  });

  it('describes a rule of the application with one of their names, but no lists, as any rule without a converter', () => {
    const own = (name: string): ReturnType<typeof ValidateBy> =>
      ValidateBy({ name, validator: { validate: () => true } });
    class Custom {
      @own('anyOf') first: unknown;
      @own('isTuple') second: unknown;
      @own('validateEach') third: unknown;
    }

    expect(schemaOf(Custom).properties).toEqual({ first: {}, second: {}, third: {} });
  });
});
