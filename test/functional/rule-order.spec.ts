import {
  IsDefined,
  IsString,
  MaxLength,
  MinLength,
  ValidateBy,
  ValidateNested,
  registerDecorator,
  validate,
  validateSync,
} from '../../src';
import type { MemberDecorator, ValidationError } from '../../src';

/** Applies decorators in the order given, as NestJS's applyDecorators does: the decorators of a composite decorator. */
function applyDecorators(...decorators: MemberDecorator[]): MemberDecorator {
  return (target: unknown, key: unknown, descriptor?: unknown) => {
    for (const decorator of decorators) (decorator as (...args: unknown[]) => void)(target, key, descriptor);
  };
}

/** The names of the failed constraints of each error, in the order they were recorded. */
const constraintsOf = (errors: ValidationError[]): string[][] =>
  errors.map(error => Object.keys(error.constraints ?? {}));

/**
 * An async rule that records when it starts and when it settles, a few turns of the event loop apart.
 */
function Recorded(name: string, valid: boolean, events: string[]): MemberDecorator {
  return ValidateBy({
    name,
    async: true,
    validator: {
      validate: async (): Promise<boolean> => {
        events.push(`${name} starts`);
        await new Promise(resolve => setTimeout(resolve, 1));
        events.push(`${name} settles`);
        return valid;
      },
    },
  });
}

describe('the order of the rules of a property', () => {
  it('runs the rules in the order they are written', () => {
    class Post {
      @IsString()
      @MinLength(3)
      title: unknown = 5;
    }

    class Reversed {
      @MinLength(3)
      @IsString()
      title: unknown = 5;
    }

    expect(constraintsOf(validateSync(new Post()))).toEqual([['isString', 'minLength']]);
    expect(constraintsOf(validateSync(new Reversed()))).toEqual([['minLength', 'isString']]);
  });

  it('stops at the failed rule written first with stopAtFirstError', () => {
    class Post {
      @IsString()
      @MinLength(3)
      title: unknown = 5;
    }

    class Reversed {
      @MinLength(3)
      @IsString()
      title: unknown = 5;
    }

    expect(validateSync(new Post(), { stopAtFirstError: true })[0]?.constraints).toEqual({
      isString: 'title must be a string',
    });
    expect(validateSync(new Reversed(), { stopAtFirstError: true })[0]?.constraints).toEqual({
      minLength: 'title must be longer than or equal to 3 characters',
    });
  });

  it('keeps the order in which a composite decorator applies its decorators', () => {
    const IsTitle = (): MemberDecorator => applyDecorators(IsString(), MinLength(3), MaxLength(2));

    class Post {
      @IsTitle()
      title: unknown = 5;
    }

    expect(constraintsOf(validateSync(new Post()))).toEqual([['isString', 'minLength', 'maxLength']]);
  });

  it('runs @IsDefined first, whatever its place', () => {
    class Post {
      @IsString()
      @IsDefined()
      title: unknown;
    }

    expect(validateSync(new Post(), { stopAtFirstError: true })[0]?.constraints).toEqual({
      isDefined: 'title should not be null or undefined',
    });
  });

  it('runs the rules of the ancestors first, from the root down, and then those of the class', () => {
    class Root {
      @IsString()
      name: unknown = 5;
    }

    class Middle extends Root {
      @MinLength(3)
      override name: unknown = 5;
    }

    class Leaf extends Middle {
      @MaxLength(1)
      override name: unknown = 5;
    }

    expect(constraintsOf(validateSync(new Leaf()))).toEqual([['isString', 'minLength', 'maxLength']]);
    expect(validateSync(new Leaf(), { stopAtFirstError: true })[0]?.constraints).toEqual({
      isString: 'name must be a string',
    });
  });

  it('runs the rules of registerDecorator after those of the decorators, in the order of the calls', () => {
    class Post {
      @IsString()
      title: unknown = 5;
    }

    for (const name of ['first', 'second']) {
      registerDecorator({ target: Post, propertyName: 'title', name, validator: { validate: () => false } });
    }

    expect(constraintsOf(validateSync(new Post()))).toEqual([['isString', 'first', 'second']]);
  });
});

describe('the async rules of a property', () => {
  it('start together without stopAtFirstError', async () => {
    const events: string[] = [];
    class Account {
      @Recorded('isFree', true, events)
      @Recorded('isAllowed', true, events)
      name = 'x';
    }

    expect(await validate(new Account())).toEqual([]);
    expect(events.slice(0, 2)).toEqual(['isFree starts', 'isAllowed starts']);
  });

  it('run one after the other with stopAtFirstError, in the order they are written', async () => {
    const events: string[] = [];
    class Account {
      @Recorded('isFree', true, events)
      @Recorded('isAllowed', true, events)
      name = 'x';
    }

    expect(await validate(new Account(), { stopAtFirstError: true })).toEqual([]);
    expect(events).toEqual(['isFree starts', 'isFree settles', 'isAllowed starts', 'isAllowed settles']);
  });

  it('stop at the first one that fails with stopAtFirstError, so that the later rules never run', async () => {
    const events: string[] = [];
    class Account {
      @Recorded('isFree', false, events)
      @Recorded('isAllowed', true, events)
      @IsString()
      name: unknown = 1;
    }

    const errors = await validate(new Account(), { stopAtFirstError: true });

    expect(constraintsOf(errors)).toEqual([['isFree']]);
    expect(events).toEqual(['isFree starts', 'isFree settles']);
    // Without the option every rule runs.
    expect(constraintsOf(await validate(new Account()))).toEqual([['isFree', 'isString']]);
  });

  it('hold the nested validation of their property with stopAtFirstError until they pass', async () => {
    const events: string[] = [];
    class Profile {
      @IsString()
      bio: unknown = 1;
    }
    class Account {
      @Recorded('isFree', false, events)
      @ValidateNested()
      profile = new Profile();
    }

    const [stopped] = await validate(new Account(), { stopAtFirstError: true });
    const [full] = await validate(new Account());

    expect(Object.keys(stopped?.constraints ?? {})).toEqual(['isFree']);
    expect(stopped?.children).toEqual([]);
    expect(events).toEqual(['isFree starts', 'isFree settles', 'isFree starts', 'isFree settles']);
    // Without the option the nested values are validated at once.
    expect(full?.children?.map(child => child.property)).toEqual(['bio']);
  });

  it('stop between two @ValidateNested() rules with stopAtFirstError', async () => {
    class Account {
      @ValidateNested({ message: 'first' }) @ValidateNested({ message: 'second' }) profile: unknown = 1;
    }

    const messages = async (stopAtFirstError: boolean): Promise<unknown> =>
      (await validate(new Account(), { stopAtFirstError }))[0]?.constraints;
    // Two rules with one key: the last one keeps its message, unless the first one ended the validation.
    expect(await messages(true)).toEqual({ nestedValidation: 'first' });
    expect(await messages(false)).toEqual({ nestedValidation: 'second' });
  });

  it('reject the validation with the error of a rule that throws, and run no later rule with stopAtFirstError', async () => {
    const events: string[] = [];
    class Account {
      @ValidateBy({
        name: 'isReachable',
        async: true,
        validator: { validate: () => Promise.reject(new Error('The service is down.')) },
      })
      @Recorded('isAllowed', true, events)
      name = 'x';
    }

    await expect(validate(new Account(), { stopAtFirstError: true })).rejects.toThrow('The service is down.');
    expect(events).toEqual([]);
  });
});
