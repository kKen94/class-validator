import {
  AllowIf,
  IsInt,
  IsString,
  Validate,
  ValidateBy,
  ValidateIf,
  ValidateNested,
  ValidateObject,
  ValidatorConstraint,
  toStandardSchema,
  validate,
  validateSync,
} from '../../src';
import type {
  MemberDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraintInterface,
  ValidatorOptions,
} from '../../src';
import { failuresOf, messagesOf } from '../fixtures/failures';

const received: [source: string, context: unknown][] = [];

function record(source: string, args: ValidationArguments): void {
  received.push([source, args.context]);
}

/** A rule that fails, and records the context that its validator and its message receive. */
function Records(name: string, validationOptions?: ValidationOptions): MemberDecorator {
  return ValidateBy(
    {
      name,
      validator: {
        validate: (_value, args) => {
          record(`${name} check`, args);
          return false;
        },
        defaultMessage: args => {
          record(`${name} message`, args);
          return '';
        },
      },
    },
    validationOptions,
  );
}

class Line {
  @Records('nested') code = 'a';
}

@ValidatorConstraint({ name: 'asyncRule', async: true })
class AsyncRule implements ValidatorConstraintInterface {
  async validate(_value: unknown, args: ValidationArguments): Promise<boolean> {
    await Promise.resolve();
    record('async rule', args);
    return true;
  }
}

class Order {
  @Records('property', {
    validateIf: (_order, _value, args) => {
      record('validateIf option', args);
      return true;
    },
  })
  name = 'a';

  @Records('item', { each: true }) tags = ['a'];

  @ValidateIf((_order, _value, args) => {
    record('@ValidateIf()', args);
    return false;
  })
  note = 'a';

  @AllowIf((_order, _value, args) => {
    record('@AllowIf()', args);
    return false;
  })
  secret = undefined;

  @IsString({
    message: args => {
      record('message', args);
      return '';
    },
  })
  size: unknown = 1;

  @Validate(AsyncRule) async = 'a';
}

class Basket {
  @ValidateNested({ each: true }) lines = [new Line()];
  @ValidateNested() order = new Order();
}

const sources = [
  'nested check',
  'nested message',
  'validateIf option',
  'property check',
  'property message',
  'item check',
  'item message',
  '@ValidateIf()',
  '@AllowIf()',
  'message',
];

describe('the context option', () => {
  beforeEach(() => {
    received.length = 0;
  });

  it('gives the same value, by identity, to every validator, condition and message', async () => {
    const context = { tenant: 'acme' };
    const messages = (failure: ValidationArguments): undefined => {
      record('messages option', failure);
    };
    await validate(new Basket(), { context, messages });

    const seen = new Set(received.map(([source]) => source));
    expect(sources.filter(source => !seen.has(source))).toEqual([]);
    expect(seen).toContain('messages option');
    expect(seen).toContain('async rule');
    expect(received.filter(([, value]) => value !== context)).toEqual([]);

    received.length = 0;
    validateSync(new Basket(), { context });
    expect(received.map(([source]) => source).sort()).toEqual([...sources].sort());
    expect(received.filter(([, value]) => value !== context)).toEqual([]);
  });

  it('reaches the rules of an object as a whole', () => {
    @ValidateObject({
      validate: (_form, args) => {
        record('check', args);
        return false;
      },
      defaultMessage: args => {
        record('message', args);
        return '';
      },
    })
    class Form {}
    validateSync(new Form(), { context: 7 });

    expect(received).toEqual([
      ['check', 7],
      ['message', 7],
    ]);
  });

  it('is undefined without the option, whatever the type of the value otherwise', () => {
    validateSync(new Order());
    expect(received.length).toBeGreaterThan(0);
    expect(received.filter(([, value]) => value !== undefined)).toEqual([]);

    received.length = 0;
    validateSync(new Order(), { context: null });
    expect(received.filter(([, value]) => value !== null)).toEqual([]);
  });

  it('is never read, and never in the errors', async () => {
    const context = new Proxy(
      {},
      {
        get: () => {
          throw new Error('read');
        },
        ownKeys: () => {
          throw new Error('listed');
        },
      },
    );
    const options: ValidatorOptions = {
      context,
      validationError: { target: true, value: true, constraintValues: true },
      whitelist: true,
      forbidNonWhitelisted: true,
    };
    const order = Object.assign(new Order(), { extra: 1 });

    for (const errors of [validateSync(order, options), await validate(order, options)]) {
      expect(failuresOf(errors)).toEqual([
        'extra: whitelistValidation',
        'name: property',
        'tags.0: item',
        'size: isString',
      ]);
      expect(() => JSON.stringify(errors)).not.toThrow();
    }
  });

  it('is not the context of a decorator, which the errors hold', () => {
    class Post {
      @IsInt({ context: { code: 'E1' } }) views: unknown = 'x';
    }
    const [error] = validateSync(new Post(), { context: { tenant: 'acme' } });

    expect(error?.contexts).toEqual({ isInt: { code: 'E1' } });
  });

  it('reaches the rules of a Standard Schema validator through its options', async () => {
    const schema = toStandardSchema(Order, { validator: { context: 'request 1' } });
    await schema['~standard'].validate(new Order());

    expect(new Set(received.map(([, value]) => value))).toEqual(new Set(['request 1']));
  });
});

describe('the arguments of a rule', () => {
  it('hold the item and its place with each, in the check and in the message', () => {
    const seen: unknown[] = [];
    const see = ({ value, property, key }: ValidationArguments): string => {
      seen.push([value, property, key]);
      return '';
    };
    class List {
      @IsInt({ each: true, message: see }) array: unknown = [1, 'a'];
      @IsInt({ each: true, message: see }) set: unknown = new Set(['b']);
      @IsInt({ each: true, message: see }) map: unknown = new Map([[{ id: 1 }, 'c']]);
      @IsInt({ each: 'record', message: see }) record: unknown = { first: 'd' };
      @IsInt({ message: see }) property: unknown = 'e';
    }
    validateSync(new List());

    expect(seen).toEqual([
      ['a', 'array', 1],
      ['b', 'set', 0],
      ['c', 'map', { id: 1 }],
      ['d', 'record', 'first'],
      ['e', 'property', undefined],
    ]);
  });

  it('are one object for the check and the message, by which a rule passes what it found', async () => {
    const found = new WeakMap<ValidationArguments, string>();
    const validator: ValidatorConstraintInterface = {
      validate: (value, args) => {
        const word = String(value)
          .split(' ')
          .find(part => part.length > 3);
        if (word !== undefined) found.set(args, word);
        return word === undefined;
      },
      defaultMessage: args => `$property has the long word ${String(found.get(args))}`,
    };
    const later: ValidatorConstraintInterface = {
      ...validator,
      validate: async (value, args) => {
        await Promise.resolve();
        return validator.validate(value, args);
      },
    };
    class Post {
      @ValidateBy({ name: 'short', validator }) title = 'a very short one';
      @ValidateBy({ name: 'short', validator }, { each: true }) tags = ['fine', 'so', 'a bbbb'];
      @ValidateBy({ name: 'later', async: true, validator: later }, { each: true }) notes = ['x yyyy', 'zzzz'];
    }

    expect(messagesOf(await validate(new Post()))).toEqual([
      'title has the long word very',
      'tags[0] has the long word fine',
      'tags[2] has the long word bbbb',
      'notes[0] has the long word yyyy',
      'notes[1] has the long word zzzz',
    ]);
  });
});
