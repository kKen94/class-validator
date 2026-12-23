import {
  IS_BIG_INT,
  IsBigInt,
  IsDivisibleBy,
  IsNegative,
  IsPositive,
  Max,
  Min,
  isBigInt,
  isDivisibleBy,
  isInt,
  isNegative,
  isNumber,
  isPositive,
  max,
  min,
  validateSync,
} from '../../src';
import { errorsOf, messagesOf } from '../fixtures/failures';

describe('isBigInt and @IsBigInt()', () => {
  class Account {
    @IsBigInt()
    balance: unknown;

    constructor(balance: unknown) {
      this.balance = balance;
    }
  }

  it('accept a bigint, and no other value', async () => {
    for (const value of [0n, -5n, 2n ** 64n]) {
      expect(isBigInt(value)).toBe(true);
      expect(await errorsOf(() => new Account(value))).toEqual([]);
    }
    for (const value of [5, 0, '5', '5n', true, null, undefined, Object(5n), [5n]]) {
      expect(isBigInt(value)).toBe(false);
      expect(messagesOf(await errorsOf(() => new Account(value)))).toEqual(['balance must be a bigint']);
    }
  });

  it('name the rule by its constant', () => {
    expect(IS_BIG_INT).toBe('isBigInt');
    expect(Object.keys(validateSync(new Account(5))[0]?.constraints ?? {})).toEqual([IS_BIG_INT]);
  });

  it('leave to isNumber and isInt the numbers, which are no bigint for them either', () => {
    expect([isNumber(5n), isInt(5n)]).toEqual([false, false]);
    expect([isNumber(5), isInt(5)]).toEqual([true, true]);
  });
});

describe('the rules that compare numbers', () => {
  const NUMBERS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  /** 2 ** 53 + 1, which no number holds: `Number()` rounds it to 2 ** 53. */
  const PAST_NUMBERS = 2n ** 53n + 1n;

  it.each([
    ['min', min],
    ['max', max],
    ['isDivisibleBy', isDivisibleBy],
  ])('%s takes a bigint for the number of the same value, as the value and as the limit', (_name, check) => {
    for (const value of NUMBERS) {
      for (const limit of NUMBERS) {
        const answer = check(value, limit);
        expect(check(BigInt(value), limit)).toBe(answer);
        expect(check(value, BigInt(limit))).toBe(answer);
        expect(check(BigInt(value), BigInt(limit))).toBe(answer);
      }
    }
  });

  it.each([
    ['isPositive', isPositive],
    ['isNegative', isNegative],
  ])('%s takes a bigint for the number of the same value', (_name, check) => {
    expect(NUMBERS.map(value => check(BigInt(value)))).toEqual(NUMBERS.map(value => check(value)));
  });

  it('are exact for the integers that no number holds', () => {
    expect([min(2 ** 53, PAST_NUMBERS), max(PAST_NUMBERS, 2 ** 53)]).toEqual([false, false]);
    expect([isDivisibleBy(PAST_NUMBERS, 2), isDivisibleBy(PAST_NUMBERS, 3)]).toEqual([false, true]);
    expect([isDivisibleBy(2 ** 53, PAST_NUMBERS), isDivisibleBy(PAST_NUMBERS, PAST_NUMBERS)]).toEqual([false, true]);
  });

  it('compare a bigint with a fraction, NaN and the infinities, as JavaScript does', () => {
    expect([min(1n, 1.5), min(2n, 1.5), max(1n, 1.5), max(2n, 1.5)]).toEqual([false, true, true, false]);
    expect([min(1.5, 1n), min(1.5, 2n), max(1.5, 1n), max(1.5, 2n)]).toEqual([true, false, false, true]);
    expect([min(1n, NaN), max(1n, NaN), min(1n, -Infinity), max(1n, Infinity)]).toEqual([false, false, true, true]);
  });

  it('divide a bigint and a number that is no integer as two numbers, where % throws for the two types', () => {
    for (const divisor of [0.5, 1.5, 2.5, NaN, Infinity]) {
      expect(isDivisibleBy(3n, divisor)).toBe(isDivisibleBy(3, divisor));
      expect(isDivisibleBy(divisor, 3n)).toBe(isDivisibleBy(divisor, 3));
    }
    expect(isDivisibleBy(3n, 1.5)).toBe(true);
  });

  it('refuse a value and a limit of another type', () => {
    for (const other of ['4', null, undefined, true, Object(4n)]) {
      expect([min(other, 2n), max(other, 9n), isDivisibleBy(other, 2n)]).toEqual([false, false, false]);
      expect([isPositive(other), isNegative(other)]).toEqual([false, false]);
      const limit = other as bigint;
      expect([min(4n, limit), max(4n, limit), isDivisibleBy(4n, limit)]).toEqual([false, false, false]);
    }
  });

  class Transfer {
    @Min(10n)
    @Max(100)
    @IsPositive()
    @IsDivisibleBy(5n)
    amount: unknown;

    @IsNegative()
    fee = -1n;

    constructor(amount: unknown) {
      this.amount = amount;
    }
  }

  it('take a bigint as decorators, and write the limit in the message', async () => {
    for (const amount of [10n, 100n, 10, 100]) expect(await errorsOf(() => new Transfer(amount))).toEqual([]);
    for (const amount of [101n, 101]) {
      expect(messagesOf(await errorsOf(() => new Transfer(amount)))).toEqual([
        'amount must not be greater than 100',
        'amount must be divisible by 5',
      ]);
    }
    for (const amount of [-5n, -5]) {
      expect(messagesOf(await errorsOf(() => new Transfer(amount)))).toEqual([
        'amount must not be less than 10',
        'amount must be a positive number',
      ]);
    }
  });

  it('refuse a divisor of 0n when the class is defined, as they do 0', () => {
    const message = '@IsDivisibleBy needs an integer divisor other than zero, got 0.';
    expect(() => IsDivisibleBy(0n)).toThrow(new RangeError(message));
    expect(() => IsDivisibleBy(0)).toThrow(new RangeError(message));
    expect(() => IsDivisibleBy(-PAST_NUMBERS)).not.toThrow();
  });

  it('leave the bigint in the error, which JSON.stringify takes only without the value', () => {
    const errors = validateSync(new Transfer(101n));
    expect(errors[0]?.value).toBe(101n);
    expect(() => JSON.stringify(errors)).toThrow(TypeError);

    const withoutValues = validateSync(new Transfer(101n), { validationError: { value: false } });
    expect(JSON.parse(JSON.stringify(withoutValues))).toEqual([
      { property: 'amount', children: [], constraints: withoutValues[0]?.constraints },
    ]);
  });
});
