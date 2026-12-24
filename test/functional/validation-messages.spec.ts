import { IsEmail, IsInt, IsString, MinLength, ValidateNested, ValidateObject, validate, validateSync } from '../../src';
import type { MessageArguments, ValidationError } from '../../src';
import { messagesOf } from '../fixtures/failures';

/** The messages of the errors, by path. */
function messages(errors: ValidationError[], parent = ''): Record<string, Record<string, string>> {
  const found: Record<string, Record<string, string>> = {};
  for (const error of errors) {
    const path = parent && error.property ? `${parent}.${error.property}` : parent || error.property;
    if (error.constraints) found[path] = error.constraints;
    Object.assign(found, messages(error.children ?? [], path));
  }
  return found;
}

class User {
  @IsEmail() email = 'not an email';
  @MinLength(3, { message: 'too short' }) name = 'Al';
}

const italian: Record<string, string> = {
  isEmail: '$property deve essere un indirizzo email',
  minLength: '$property è troppo corto',
};

describe('the messages option', () => {
  it('gives the message of each failure whose decorator gives none, with the tokens of messages', () => {
    const errors = validateSync(new User(), { messages: ({ rule }) => italian[rule] });

    expect(messages(errors)).toEqual({
      email: { isEmail: 'email deve essere un indirizzo email' },
      name: { minLength: 'too short' },
    });
  });

  it('falls back to the default message when it returns undefined, or anything but a string', () => {
    const errors = validateSync(new User(), { messages: () => undefined });
    const numbers = validateSync(new User(), { messages: () => 7 as unknown as string });

    expect(messages(errors).email).toEqual({ isEmail: 'email must be an email' });
    expect(messages(numbers).email).toEqual({ isEmail: 'email must be an email' });
  });

  it('receives the rule, its default message and the arguments of the rule, for failures only', () => {
    const received: MessageArguments[] = [];
    class Tags {
      @IsString({ each: true }) tags = ['a', 1];
      @IsString() title = 'fine';
    }
    const tags = new Tags();
    const context = { language: 'it' };
    validateSync(tags, {
      context,
      messages: failure => {
        received.push(failure);
        return undefined;
      },
    });

    expect(received).toEqual([
      {
        rule: 'isString',
        defaultMessage: '$property must be a string',
        value: 1,
        constraints: [],
        targetName: 'Tags',
        object: tags,
        property: 'tags',
        key: 1,
        root: tags,
        context,
      },
    ]);
  });

  it('wins over dismissDefaultMessages, which still drops the messages it does not give', () => {
    const errors = validateSync(new User(), {
      dismissDefaultMessages: true,
      messages: ({ rule }) => (rule === 'isEmail' ? 'bad email' : undefined),
    });
    class Count {
      @IsInt() count = 'x';
    }

    expect(messages(errors)).toEqual({ email: { isEmail: 'bad email' }, name: { minLength: 'too short' } });
    expect(messages(validateSync(new Count(), { dismissDefaultMessages: true }))).toEqual({ count: { isInt: '' } });
    expect(messages(validateSync(new Count(), { dismissDefaultMessages: true, messages: () => undefined }))).toEqual({
      count: { isInt: '' },
    });
  });

  it('gives way to a message of the decorator, unless it is empty', () => {
    class Messages {
      @IsInt({ message: '' }) empty = 'x';
      @IsInt({ message: () => '' }) emptyFunction = 'x';
      @IsInt({ message: args => `${args.property} is no integer` }) own = 'x';
    }
    const errors = validateSync(new Messages(), { messages: ({ rule }) => `${rule} from the option` });

    expect(messages(errors)).toEqual({
      empty: { isInt: 'isInt from the option' },
      emptyFunction: { isInt: 'isInt from the option' },
      own: { isInt: 'own is no integer' },
    });
  });

  it('names the failures that the validation reports itself', () => {
    class Address {
      @IsString() city = 'Rome';
    }
    class Customer {
      @ValidateNested() address: unknown = 'Main Street';
      @ValidateNested({ each: true }) addresses: unknown[] = [new Address(), 3];
      @IsString({ each: true }) tags: unknown = 'one';
      @IsString({ each: 'record' }) notes: unknown = [];
    }
    const received: string[] = [];
    const options = {
      messages: ({ rule, defaultMessage }: MessageArguments) => {
        received.push(`${rule}: ${defaultMessage}`);
        return `${rule} of $property`;
      },
    };

    expect(messages(validateSync(new Customer(), options))).toEqual({
      address: { nestedValidation: 'nestedValidation of address' },
      'addresses.1': { nestedValidation: 'nestedValidation of addresses[1]' },
      tags: { isArray: 'isArray of tags' },
      notes: { isObject: 'isObject of notes' },
    });
    expect(messages(validateSync({ name: 'plain' }, options))).toEqual({
      '': { unknownValue: 'unknownValue of ""' },
    });
    expect(
      messages(
        validateSync(Object.assign(new Address(), { extra: 1 }), {
          ...options,
          whitelist: true,
          forbidNonWhitelisted: true,
        }),
      ),
    ).toEqual({
      extra: { whitelistValidation: 'whitelistValidation of extra' },
    });
    expect(received).toEqual([
      'nestedValidation: $property must be an object',
      'nestedValidation: $property must be an object',
      'isArray: $property must be an array',
      'isObject: $property must be an object',
      'unknownValue: an unknown value was passed to the validate function',
      'whitelistValidation: property $property should not exist',
    ]);
  });

  it('gives the arguments of an unknown value: the value as the object when it is one, and no class', () => {
    const received: MessageArguments[] = [];
    const record = (failure: MessageArguments): undefined => {
      received.push(failure);
      return undefined;
    };
    const plain = { name: 'plain' };
    validateSync(plain, { messages: record });
    validateSync(null as unknown as object, { messages: record });
    validateSync(record, { messages: record });

    expect(received).toEqual([
      expect.objectContaining({
        rule: 'unknownValue',
        property: '',
        targetName: '',
        object: plain,
        value: plain,
        root: plain,
      }),
      expect.objectContaining({
        rule: 'unknownValue',
        property: '',
        targetName: '',
        object: {},
        value: null,
        root: {},
      }),
      expect.objectContaining({ rule: 'unknownValue', object: {}, value: record, root: record }),
    ]);
  });

  it('has no name for $property in a rule of a whole object, wherever the object is', () => {
    @ValidateObject({ validate: () => false }, { message: '$property is wrong' })
    class Address {}
    class User {
      @ValidateNested() address = new Address();
    }

    expect(messagesOf(validateSync(new Address()))).toEqual(['"" is wrong']);
    expect(messagesOf(validateSync(new User()))).toEqual(['"" is wrong']);
  });

  it('names the rules of @ValidateObject()', () => {
    @ValidateObject({ validate: () => false }, { name: 'consistent' })
    class Form {}

    expect(messages(validateSync(new Form(), { messages: ({ rule }) => `the form is not ${rule}` }))).toEqual({
      '': { consistent: 'the form is not consistent' },
    });
  });

  it('keeps the default message of @ValidateNested(), which dismissDefaultMessages now drops', () => {
    class Holder {
      @ValidateNested() child: unknown = 1;
      @ValidateNested({ each: true }) children: unknown[] = [1];
    }

    expect(messages(validateSync(new Holder()))).toEqual({
      child: { nestedValidation: 'child must be an object' },
      'children.0': { nestedValidation: 'children[0] must be an object' },
    });
    expect(messages(validateSync(new Holder(), { dismissDefaultMessages: true }))).toEqual({
      child: { nestedValidation: '' },
      'children.0': { nestedValidation: '' },
    });
  });

  it('rejects the validation with what it throws, and throws it from validateSync', async () => {
    const failure = new Error('no translation');
    const options = {
      messages: (): string => {
        throw failure;
      },
    };

    await expect(validate(new User(), options)).rejects.toBe(failure);
    expect(() => validateSync(new User(), options)).toThrow(failure);
  });
});
