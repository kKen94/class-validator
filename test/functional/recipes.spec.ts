import {
  type ClassConstructor,
  Exclude,
  Expose,
  instanceToPlain,
  plainToInstance,
  Transform,
  Type,
} from '@kken94/class-transformer';
import {
  AnyOf,
  EqualsProperty,
  getMetadataStorage,
  IsDate,
  IsDateString,
  IsEmail,
  IsInstance,
  IsInt,
  IsOptional,
  IsString,
  isURL,
  IsUrl,
  Length,
  Matches,
  MaxLength,
  Min,
  MinLength,
  nestedClassesOf,
  NotMatches,
  Validate,
  validate,
  ValidateBy,
  ValidateNested,
  ValidateObject,
  validateSync,
  ValidatorConstraint,
} from '../../src';
import type { AnyClass, ValidationArguments, ValidatorConstraintInterface } from '../../src';
import { PartialType, PickType } from '../../src/mapped-types';
import { messagesOf } from '../fixtures/failures';

// The recipes of docs/recipes.md, and the examples of the other guides that no other test holds.

const messages = (object: object): string[] => messagesOf(validateSync(object));

it('a pattern refuses a text that is blank', () => {
  class Comment {
    @Matches(/\S/, { message: '$property must not be blank' }) text!: string;
  }

  expect(messages(Object.assign(new Comment(), { text: ' a ' }))).toEqual([]);
  for (const text of ['', '   ', '\n']) {
    expect(messages(Object.assign(new Comment(), { text }))).toEqual(['text must not be blank']);
  }
});

it('a transformation treats an empty field of a form as missing', () => {
  class Profile {
    @Transform(({ value }: { value: unknown }) => (value === '' ? undefined : value))
    @IsOptional()
    @IsUrl()
    website?: string;
  }

  const profile = plainToInstance(Profile, { website: '' });
  expect(profile.website).toBeUndefined();
  expect(messages(profile)).toEqual([]);
  expect(messages(plainToInstance(Profile, { website: 'x' }))).toEqual(['website must be a URL address']);
});

it('a rule of the object asks for one of two properties, and not both', () => {
  @ValidateObject(
    { validate: (login: Login) => (login.email == null) !== (login.userName == null) },
    { name: 'emailOrUserName', message: 'give either email or userName' },
  )
  class Login {
    @IsOptional() @IsEmail() email?: string;
    @IsOptional() @IsString() userName?: string;
  }

  expect(messages(Object.assign(new Login(), { userName: 'ada' }))).toEqual([]);
  expect(messages(Object.assign(new Login(), { userName: 'ada', email: null }))).toEqual([]);
  expect(messages(Object.assign(new Login(), { email: null }))).toEqual(['give either email or userName']);
  expect(messages(Object.assign(new Login(), { email: 'ada@example.com' }))).toEqual([]);
  const [error] = validateSync(new Login());
  expect(error).toMatchObject({ property: '', constraints: { emailOrUserName: 'give either email or userName' } });
  expect(messages(Object.assign(new Login(), { userName: 'ada', email: 'ada@example.com' }))).toHaveLength(1);
});

it('a type function makes a date of a text with its time and its offset', () => {
  class Booking {
    @Type(() => Date) @IsDate() start!: Date;
    @IsDateString() birthday!: string;
  }
  const book = (start: string) => messages(plainToInstance(Booking, { start, birthday: '1990-12-31' }));

  expect(book('2026-01-01T10:00:00Z')).toEqual([]);
  expect(book('2026-01-01')).toEqual(['start must be a Date instance']);
  expect(book('2026-01-01T10:00:00')).toEqual(['start must be a Date instance']);
});

it('a type function makes numbers of the texts of a query', () => {
  class Paging {
    @Type(() => Number) @IsInt() @Min(1) page!: number;
  }

  const paging = plainToInstance(Paging, { page: '3' });
  expect(paging.page).toBe(3);
  expect(messages(paging)).toEqual([]);
  expect(messages(plainToInstance(Paging, { page: 'x' }))).toEqual([
    'page must be an integer number',
    'page must not be less than 1',
  ]);
});

it('an array has no rules, unless a class holds it', () => {
  class City {
    @IsString() name: unknown;
  }
  class Cities {
    @ValidateNested({ each: true }) cities = [new City()];
  }

  expect(messages([new City()])).toEqual(['an unknown value was passed to the validate function']);
  expect(messages(new Cities())).toEqual(['name must be a string']);
});

describe('two properties are compared', () => {
  it('when they must be equal', () => {
    class Signup {
      @MinLength(12) password = 'correct horse';
      @EqualsProperty('password') passwordConfirmation = 'correct horse';
    }

    expect(messages(new Signup())).toEqual([]);
    expect(messages(Object.assign(new Signup(), { passwordConfirmation: 'x' }))).toEqual([
      'passwordConfirmation must match password',
    ]);
  });

  it('when they must be in order, once both are dates', () => {
    @ValidateObject(
      { validate: (stay: Stay) => stay.from < stay.to },
      { name: 'fromBeforeTo', message: 'to must come after from', properties: ['from', 'to'], property: 'to' },
    )
    class Stay {
      @IsDate() from = new Date(2);
      @IsDate() to = new Date(1);
    }

    expect(validateSync(new Stay())).toMatchObject([
      { property: 'to', constraints: { fromBeforeTo: expect.any(String) } },
    ]);
    expect(messages(Object.assign(new Stay(), { to: 'x' }))).toEqual(['to must be a Date instance']);
    expect(messages(Object.assign(new Stay(), { to: new Date(3) }))).toEqual([]);
  });
});

it('a function makes a page of any class', () => {
  class City {
    @IsString() name!: string;
  }
  function pageOf<T extends object>(itemType: ClassConstructor<T>) {
    class Page {
      @IsInt() total!: number;
      @ValidateNested({ each: true }) @Type(() => itemType) items!: T[];
    }
    return Page;
  }
  class CityPage extends pageOf(City) {}

  const page = plainToInstance(CityPage, { total: 1, items: [{ name: 'Rome' }, { name: 7 }] });
  expect(page.items[0]).toBeInstanceOf(City);
  expect(validateSync(page)).toMatchObject([
    { property: 'items', children: [{ property: '1', children: [{ property: 'name' }] }] },
  ]);
});

it('a partial type validates what a PATCH sent, and refuses null', () => {
  class CreateUser {
    @IsString() name!: string;
    @IsEmail() email!: string;
  }
  class UpdateUser extends PartialType(CreateUser, { skipNullProperties: false }) {}
  const read = (body: object): UpdateUser => plainToInstance(UpdateUser, body, { exposeUnsetFields: false });

  expect(messages(read({ email: 'ada' }))).toEqual(['email must be an email']);
  expect(messages(read({}))).toEqual([]);
  expect(messages(read({ name: null }))).toEqual(['name must be a string']);
  expect(Object.keys(read({ name: 'Ada' }))).toEqual(['name']);
});

it('a rule asks the database that the context holds, after the cheaper rules', async () => {
  interface Context {
    isEmailTaken(email: string): Promise<boolean>;
  }
  @ValidatorConstraint({ name: 'isEmailFree', async: true })
  class IsEmailFree implements ValidatorConstraintInterface {
    async validate(email: unknown, { context }: ValidationArguments<object, Context>): Promise<boolean> {
      return typeof email === 'string' && !(await context.isEmailTaken(email));
    }
    defaultMessage(): string {
      return '$value is already taken';
    }
  }
  class NewAccount {
    @IsEmail() @Validate(IsEmailFree) email!: string;
  }
  const isEmailTaken = jest.fn((email: string) => Promise.resolve(email.startsWith('ada')));
  const check = async (email: string): Promise<string[]> =>
    messagesOf(
      await validate(Object.assign(new NewAccount(), { email }), { context: { isEmailTaken }, stopAtFirstError: true }),
    );

  expect(await check('x')).toEqual(['email must be an email']);
  expect(isEmailTaken).not.toHaveBeenCalled();
  expect(await check('ada@example.com')).toEqual(['ada@example.com is already taken']);
  expect(await check('bob@example.com')).toEqual([]);
});

it('a message depends on the value', () => {
  class Post {
    @MaxLength(3, {
      message: ({ value, constraints: [max] }) =>
        typeof value === 'string'
          ? `title is ${value.length - Number(max)} characters too long`
          : 'title must be a text',
    })
    title: unknown = 'hello';
  }

  expect(messages(new Post())).toEqual(['title is 2 characters too long']);
  expect(messages(Object.assign(new Post(), { title: 1 }))).toEqual(['title must be a text']);
});

it('the messages option translates by the key of the rule', () => {
  const texts: Record<string, Record<string, string>> = {
    it: { minLength: '$property: almeno $constraint1 caratteri' },
  };
  class User {
    @MinLength(3) name = 'a';
  }
  const inLanguage = (language: string): string[] =>
    messagesOf(validateSync(new User(), { messages: ({ rule }) => texts[language]?.[rule] }));

  expect(inLanguage('it')).toEqual(['name: almeno 3 caratteri']);
  expect(inLanguage('fr')).toEqual(['name must be longer than or equal to 3 characters']);
});

it('an email address is a URL, unless the protocol is required', () => {
  class Link {
    @IsUrl({ protocols: ['http', 'https'], require_protocol: true }) href!: string;
  }

  expect(isURL('user@example.com')).toBe(true);
  expect(messages(Object.assign(new Link(), { href: 'https://example.com' }))).toEqual([]);
  for (const href of ['user@example.com', 'example.com', 'ftp://example.com']) {
    expect(messages(Object.assign(new Link(), { href }))).toHaveLength(1);
  }
});

it('a function checks a Unix time', () => {
  const isUnixTime = (value: unknown): boolean =>
    Number.isInteger(value) && !Number.isNaN(new Date(Number(value) * 1000).getTime());

  expect([0, -1, 1_800_000_000].every(isUnixTime)).toBe(true);
  expect([1.5, '1', NaN, 1e15, undefined, 10n].some(isUnixTime)).toBe(false);
});

it('a function checks a cron expression', () => {
  const LIMITS = [
    [0, 59],
    [0, 23],
    [1, 31],
    [1, 12],
    [0, 7],
  ] as const;
  function isCron(value: unknown): boolean {
    const fields = typeof value === 'string' ? value.split(' ') : [];
    return (
      fields.length === LIMITS.length &&
      LIMITS.every(([min, max], index) =>
        fields[index]?.split(',').every(part => {
          const [, from = min, to = from] = /^(?:\*|(\d+)(?:-(\d+))?)(?:\/[1-9]\d*)?$/.exec(part) ?? [NaN, NaN];
          return Number(from) >= min && Number(to) <= max;
        }),
      )
    );
  }
  class Job {
    @ValidateBy({ name: 'isCron', validator: { validate: isCron, defaultMessage: () => '$property is no cron' } })
    schedule!: string;
  }

  for (const schedule of ['* * * * *', '*/5 8-18 * * 1,3', '0 0 1 1 7']) {
    expect(messages(Object.assign(new Job(), { schedule }))).toEqual([]);
  }
  for (const schedule of ['* * * *', '60 * * * *', '* 8-24 * * *', '* * 0 * *', 'x * * * *', '*/0 * * * *', '', 5]) {
    expect(messages(Object.assign(new Job(), { schedule }))).toEqual(['schedule is no cron']);
  }
});

it('a pattern refuses what no system takes in the name of a file', () => {
  class Upload {
    @Length(1, 255)
    @NotMatches(/[<>:"/\\|?*\p{Cc}]|^\.+$|[. ]$/u, { message: '$property must be a file name' })
    fileName!: string;
  }

  for (const fileName of ['photo.jpg', '.env', 'été 1.png']) {
    expect(messages(Object.assign(new Upload(), { fileName }))).toEqual([]);
  }
  for (const fileName of ['../photo.jpg', 'a:b', 'photo.', '..', 'a\u0000b', 'a\\b']) {
    expect(messages(Object.assign(new Upload(), { fileName }))).toEqual(['fileName must be a file name']);
  }
});

it('a picked class reads and writes as the one it comes from', () => {
  class Account {
    @IsString() @Expose({ name: 'user_name' }) userName!: string;
    @IsString() @Exclude({ toPlainOnly: true }) password!: string;
    @IsString() country!: string;
  }
  class Login extends PickType(Account, ['userName', 'password']) {}

  const login = plainToInstance(Login, { user_name: 'ada', password: 'secret' });
  expect({ ...login }).toEqual({ userName: 'ada', password: 'secret' });
  expect(messages(login)).toEqual([]);
  expect(instanceToPlain(login)).toEqual({ user_name: 'ada' });
});

it('a framework finds the nested classes that have no rules', () => {
  class Empty {}
  class City {
    @IsString() name!: string;
  }
  class Trip {
    @ValidateNested({ each: true }) @Type(() => City) stops!: City[];
    @ValidateBy({ name: 'any', validator: { validate: () => true } }) note?: string;
  }
  class Visit {
    @AnyOf([[IsInstance(Empty), ValidateNested()], IsString()]) place!: unknown;
  }
  const storage = getMetadataStorage();
  const classesOf = (target: AnyClass): (AnyClass | undefined)[] => {
    validateSync(new (target as ClassConstructor<object>)());
    return storage.getTargetValidationMetadatas(target, false, false).flatMap(rule => nestedClassesOf(rule));
  };

  expect(classesOf(Trip)).toEqual([undefined]);
  expect(classesOf(Visit)).toEqual([Empty]);
  expect(storage.getTargetValidationMetadatas(Empty, false, false)).toEqual([]);
});
