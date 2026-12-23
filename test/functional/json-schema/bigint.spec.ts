import { Type, defaultMetadataStorage } from '@kken94/class-transformer';
import {
  ArrayContains,
  Equals,
  IsBigInt,
  IsDefined,
  IsDivisibleBy,
  IsIn,
  IsInt,
  IsNegative,
  IsNotIn,
  IsOptional,
  IsPositive,
  Max,
  Min,
  NotEquals,
} from '../../../src';
import { targetConstructorToSchema } from '../../../src/json-schema';

/** The decimal digits of a bigint, with or without a sign, as class-transformer reads and writes them. */
const DIGITS = { type: 'string', pattern: '^[+-]?\\d+$' };

describe('the schema of @IsBigInt()', () => {
  it('keeps the limits of the value where the bigints are its items', () => {
    class Account {
      @Min(3) @IsBigInt({ each: true }) movements: unknown;
    }

    const schema = targetConstructorToSchema(Account).properties?.movements;
    expect(schema).toHaveProperty('minimum', 3);
  });

  it('describes the text that carries a bigint in JSON, which has none', () => {
    const pattern = new RegExp(DIGITS.pattern, 'u');

    class Account {
      @IsBigInt()
      balance: bigint;
    }

    expect(targetConstructorToSchema(Account)).toMatchObject({
      properties: { balance: DIGITS },
      required: ['balance'],
    });
    for (const value of [0n, -5n, 2n ** 64n]) expect(String(value)).toMatch(pattern);
    for (const text of ['+5', '007']) expect(text).toMatch(pattern);
    for (const text of ['', '-', ' 5', '5n', '1.5', '1e3', '0x1f', '1_000']) expect(text).not.toMatch(pattern);
  });

  it('has none of the limits that the numeric rules next to it give a number', () => {
    class Account {
      @Min(0n)
      @Max(10)
      @IsBigInt()
      @IsPositive()
      @IsNegative()
      @IsDivisibleBy(5n)
      balance: bigint;

      @IsBigInt({ each: true })
      @Min(0, { each: true })
      movements: bigint[];

      @IsOptional()
      @IsBigInt()
      @Max(10n)
      limit?: bigint | null;

      @IsDefined()
      @IsInt()
      @Min(0)
      level: number;
    }

    const { properties, required } = targetConstructorToSchema(Account);
    expect(properties).toEqual({
      balance: DIGITS,
      movements: { type: 'array', items: DIGITS },
      limit: { ...DIGITS, type: ['string', 'null'] },
      level: { type: 'integer', minimum: 0, not: { type: 'null' } },
    });
    expect(required).toEqual(['balance', 'movements', 'level']);

    // A converter of the application describes a number too: it is left out with them.
    const additionalConverters = { min: { type: 'number', minimum: 0, description: 'Never negative' } } as const;
    const described = targetConstructorToSchema(Account, { additionalConverters }).properties;
    expect(described).toEqual({
      ...properties,
      level: { type: 'integer', minimum: 0, not: { type: 'null' }, description: 'Never negative' },
    });
  });

  it('is the same next to a @Type() of BigInt, which class-transformer needs to make the bigint', () => {
    class Account {
      @IsBigInt()
      @Type(() => BigInt)
      balance: bigint;

      @IsBigInt({ each: true })
      @Type(() => BigInt, { collection: Set })
      movements: Set<bigint>;
    }

    const options = { classTransformerMetadataStorage: defaultMetadataStorage };
    const { properties } = targetConstructorToSchema(Account, options);
    expect(properties).toEqual({ balance: DIGITS, movements: { type: 'array', uniqueItems: true, items: DIGITS } });
  });
});

describe('a bigint among the constraints of a rule', () => {
  it('stays out of the schema, since JSON.stringify refuses it', () => {
    class Limits {
      @IsInt()
      @Min(5n)
      @Max(10n)
      @IsDivisibleBy(5n)
      level: number;

      @Equals(5n)
      equal: unknown;

      @NotEquals(5n)
      different: unknown;

      @IsIn([1n, 2n])
      listed: unknown;

      @IsNotIn([1n, 'a'])
      unlisted: unknown;

      @ArrayContains([1n])
      list: unknown[];
    }

    const schema = targetConstructorToSchema(Limits);
    expect(JSON.parse(JSON.stringify(schema))).toEqual(schema);
    expect(schema.properties).toEqual({
      level: { type: 'integer' },
      equal: {},
      different: {},
      listed: {},
      unlisted: { not: { enum: ['a'] } },
      list: { type: 'array' },
    });
  });
});
