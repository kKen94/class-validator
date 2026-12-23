import {
  Allow,
  IsDefined,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
  ValidateObject,
} from '../../src/decorators/index';
import { ValidationError, ValidationTypes, ValidatorConstraint, validate, validateSync } from '../../src';
import type { ValidatorConstraintInterface } from '../../src';
import { errorsOf, failuresOf } from '../fixtures/failures';

// Input copied onto an instance, as Object.assign(new Profile(), body) does, can carry these keys as own properties.
const OBJECT_PROTOTYPE_KEYS = ['__proto__', 'constructor', 'hasOwnProperty', 'toString'];

class Profile {
  @IsString()
  name = 'ok';
}

function profileWithKeysOfObjectPrototype(): Profile {
  const profile = new Profile();
  for (const key of OBJECT_PROTOTYPE_KEYS) {
    Object.defineProperty(profile, key, {
      value: { isAdmin: true },
      enumerable: true,
      configurable: true,
      writable: true,
    });
  }
  return profile;
}

describe('whitelist validation', () => {
  it('should strip non whitelisted properties, but leave whitelisted untouched', () => {
    class MyClass {
      @IsDefined()
      title: string;

      @Min(0)
      views: number;
    }

    const model: any = new MyClass();

    model.title = 'hello';
    model.views = 56;
    model.unallowedProperty = 42;
    return validate(model, { whitelist: true }).then(errors => {
      expect(errors.length).toEqual(0);
      expect(model.unallowedProperty).toBeUndefined();
      expect(model.title).toEqual('hello');
      expect(model.views).toEqual(56);
    });
  });

  it('should be able to whitelist with @Allow', () => {
    class MyClass {
      @Allow()
      views: number;
    }

    const model: any = new MyClass();

    model.views = 420;
    model.unallowedProperty = 'non-whitelisted';

    return validate(model, { whitelist: true }).then(errors => {
      expect(errors.length).toEqual(0);
      expect(model.unallowedProperty).toBeUndefined();
      expect(model.views).toEqual(420);
    });
  });

  it('should throw an error when forbidNonWhitelisted flag is set', () => {
    class MyPayload {
      /**
       * Since forbidUnknownValues defaults to true, we must add a property to
       * register the class in the metadata storage. Otherwise the unknown value check
       * would take priority (first check) and exit without running the whitelist logic.
       */
      @IsOptional()
      propertyToRegisterClass: string;

      nonDecorated: string;

      constructor(nonDecorated: string) {
        this.nonDecorated = nonDecorated;
      }
    }

    const instance = new MyPayload('non-whitelisted');

    return validate(instance, { whitelist: true, forbidNonWhitelisted: true }).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.target).toBeUndefined();
      expect(errors[0]?.property).toEqual('nonDecorated');
      expect(errors[0]?.constraints).toHaveProperty(ValidationTypes.WHITELIST);
      expect(() => errors[0]?.toString()).not.toThrow();
    });
  });

  it('reports a forbidden property with its name, its value and the whitelist failure, without children', () => {
    class Payload {
      @IsOptional()
      name: string;
    }
    const errors = validateSync(Object.assign(new Payload(), { extra: 1 }), {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    expect(errors).toStrictEqual([
      Object.assign(new ValidationError(), {
        value: 1,
        property: 'extra',
        children: undefined,
        constraints: { [ValidationTypes.WHITELIST]: 'property extra should not exist' },
      }),
    ]);
  });

  it('quotes the names of forbidden properties that are not identifiers, and keeps them raw in the errors', () => {
    class Payload {
      @IsOptional()
      name: string;
    }
    const lineBreak = String.fromCodePoint(0x0a);
    const payload = Object.assign(new Payload(), { 'first name': 1, [`a${lineBreak}b`]: 2 });

    const errors = validateSync(payload, { whitelist: true, forbidNonWhitelisted: true });

    expect(errors.map(error => [error.property, error.constraints])).toEqual([
      ['first name', { [ValidationTypes.WHITELIST]: 'property "first name" should not exist' }],
      [`a${lineBreak}b`, { [ValidationTypes.WHITELIST]: 'property "a\\nb" should not exist' }],
    ]);
  });

  it('strips own properties named like the members of Object.prototype', () => {
    const profile = profileWithKeysOfObjectPrototype();

    expect(validateSync(profile, { whitelist: true })).toEqual([]);
    expect(Object.keys(profile)).toEqual(['name']);
  });

  it('forbids own properties named like the members of Object.prototype', () => {
    const errors = validateSync(profileWithKeysOfObjectPrototype(), { whitelist: true, forbidNonWhitelisted: true });

    expect(errors.map(error => error.property)).toEqual(OBJECT_PROTOTYPE_KEYS);
  });

  describe('with a property without decorators that is undefined', () => {
    class Post {
      @IsString() title: unknown = 'ok';
      // A class with the fields of ES2022 holds the key of each one, whether somebody sent a value for it or not.
      note?: unknown;
    }
    const strict = { whitelist: true, forbidNonWhitelisted: true };

    it('does not report it with forbidNonWhitelisted, and leaves it there', async () => {
      const post = new Post();

      expect(Object.keys(post)).toEqual(['title', 'note']);
      expect(await errorsOf(() => new Post(), strict)).toEqual([]);
      expect(validateSync(post, strict)).toEqual([]);
      expect(Object.keys(post)).toEqual(['title', 'note']);
    });

    it('reports any other value of it, null included', async () => {
      for (const note of [null, '', 0, false]) {
        const make = (): Post => Object.assign(new Post(), { note });

        expect(failuresOf(await errorsOf(make, strict))).toEqual(['note: whitelistValidation']);
      }
    });

    it('removes it with whitelist alone', async () => {
      for (const run of [validateSync, validate]) {
        const post = new Post();

        expect(await run(post, { whitelist: true })).toEqual([]);
        expect(Object.keys(post)).toEqual(['title']);
      }
    });

    it('lets the object rules that read it run, as for any property that is not refused', async () => {
      const read: unknown[] = [];
      @ValidatorConstraint({ name: 'hasNote' })
      class HasNote implements ValidatorConstraintInterface {
        validate(post: Post): boolean {
          read.push(post.note);
          return false;
        }
      }
      @ValidateObject(HasNote, { properties: ['note'] })
      class CheckedPost extends Post {}

      expect(failuresOf(await errorsOf(() => new CheckedPost(), strict))).toEqual([': hasNote']);
      expect(read).toEqual([undefined, undefined]);
    });
  });

  it('strips the properties whose rules all belong to other groups', () => {
    class Article {
      @IsString({ groups: ['create'] })
      title = 'draft';
    }
    const article: any = new Article();
    article.extra = 1;

    expect(validateSync(article, { whitelist: true, groups: ['update'] })).toEqual([]);
    expect(Object.keys(article)).toEqual([]);
  });

  describe('with @ValidateNested({ whitelist: false })', () => {
    class Detail {
      @IsString() code: unknown = 'a';
    }
    class Event {
      @IsString() type: unknown = 'a';
      @IsOptional() @ValidateNested() detail: unknown = Object.assign(new Detail(), { deep: 1 });
    }
    class Webhook {
      @ValidateNested({ whitelist: false }) event: unknown = Object.assign(new Event(), { extra: 1 });
      @ValidateNested({ whitelist: false, each: true }) events: unknown = [Object.assign(new Event(), { extra: 2 })];
      @ValidateNested() strict: unknown = Object.assign(new Event(), { extra: 3 });
    }
    const strict = { whitelist: true, forbidNonWhitelisted: true };

    it('keeps the unknown properties of that object, or of each item, and of no other one', async () => {
      for (const run of [validateSync, validate]) {
        const webhook = new Webhook();

        expect(await run(webhook, { whitelist: true })).toEqual([]);
        expect(webhook).toEqual({
          event: { type: 'a', extra: 1, detail: { code: 'a' } },
          events: [{ type: 'a', extra: 2, detail: { code: 'a' } }],
          strict: { type: 'a', detail: { code: 'a' } },
        });
      }
    });

    it('reports none of them, and still those of the objects nested deeper', async () => {
      expect(failuresOf(await errorsOf(() => new Webhook(), strict))).toEqual([
        'event.detail.deep: whitelistValidation',
        'events.0.detail.deep: whitelistValidation',
        'strict.extra: whitelistValidation',
        'strict.detail.deep: whitelistValidation',
      ]);
    });

    it('validates the properties that the class knows as always', async () => {
      const make = (): Webhook => Object.assign(new Webhook(), { event: Object.assign(new Event(), { type: 1 }) });

      expect(failuresOf(await errorsOf(make, { whitelist: true }))).toEqual(['event.type: isString']);
    });

    it('is no way to turn the whitelist on', () => {
      class Holder {
        @ValidateNested({ whitelist: true }) event: unknown = Object.assign(new Event(), { extra: 1 });
      }
      const holder = new Holder();

      expect(validateSync(holder)).toEqual([]);
      expect(holder.event).toHaveProperty('extra', 1);
      expect(validateSync(holder, { whitelist: true })).toEqual([]);
      expect(holder.event).not.toHaveProperty('extra');
    });

    it('holds when one of the rules that apply says so', () => {
      class Holder {
        @ValidateNested({ groups: ['strict', 'both'] })
        @ValidateNested({ groups: ['open', 'both'], whitelist: false })
        event: unknown = Object.assign(new Event(), { extra: 1 });
      }
      const extraWith = (group: string): boolean => {
        const holder = new Holder();
        validateSync(holder, { whitelist: true, groups: [group] });
        return 'extra' in (holder.event as object);
      };

      expect(extraWith('strict')).toBe(false);
      expect(extraWith('open')).toBe(true);
      expect(extraWith('both')).toBe(true);
    });

    it('is replaced with the decorator, by that of a subclass', () => {
      class StrictWebhook extends Webhook {
        @ValidateNested() override event: unknown = Object.assign(new Event(), { extra: 1 });
      }
      const webhook = new StrictWebhook();
      validateSync(webhook, { whitelist: true });

      expect(webhook.event).not.toHaveProperty('extra');
      expect(webhook.events).toEqual([expect.objectContaining({ extra: 2 })]);
    });

    it('keeps everything of an object whose class has no rules, with forbidUnknownValues: false', () => {
      class Holder {
        @ValidateNested({ whitelist: false }) meta: unknown = { any: 1 };
        @ValidateNested() strict: unknown = { any: 1 };
      }
      const holder = new Holder();

      expect(validateSync(holder, { whitelist: true, forbidUnknownValues: false })).toEqual([]);
      expect(holder).toEqual({ meta: { any: 1 }, strict: {} });
    });
  });

  describe('with forbidUnknownValues: false', () => {
    // A value whose class has no rules gives no error of its own then, but none of its properties is whitelisted: the
    // NestJS ValidationPipe turns forbidUnknownValues off, and the whitelist must still hold there.
    class Undecorated {
      name = 'x';
      isAdmin = true;
    }

    class Order {
      @IsString()
      title = 'ok';

      @ValidateNested()
      customer: unknown = { name: 'n', isAdmin: true };
    }

    const options = { whitelist: true, forbidUnknownValues: false };

    it('strips every property of an object whose class has no rules, at the root and nested', () => {
      const undecorated = new Undecorated();
      const order = new Order();
      // Keys that Object.prototype has are no more whitelisted than the others.
      const body: Record<string, unknown> = { constructor: Order, toString: 'x', name: 'n' };

      expect(validateSync(undecorated, options)).toEqual([]);
      expect(validateSync(order, options)).toEqual([]);
      expect(validateSync(body, options)).toEqual([]);
      expect(Object.keys(undecorated)).toEqual([]);
      expect(order.customer).toEqual({});
      expect(Object.keys(body)).toEqual([]);
    });

    it('reports every property of an object whose class has no rules, at the root and nested', () => {
      const forbid = { ...options, forbidNonWhitelisted: true };

      expect(validateSync(new Undecorated(), forbid).map(error => [error.property, error.constraints])).toEqual([
        ['name', { [ValidationTypes.WHITELIST]: 'property name should not exist' }],
        ['isAdmin', { [ValidationTypes.WHITELIST]: 'property isAdmin should not exist' }],
      ]);
      const errors = validateSync(new Order(), forbid);
      expect(errors.map(error => error.property)).toEqual(['customer']);
      expect(errors[0]?.children?.map(error => [error.property, error.constraints])).toEqual([
        ['name', { [ValidationTypes.WHITELIST]: 'property name should not exist' }],
        ['isAdmin', { [ValidationTypes.WHITELIST]: 'property isAdmin should not exist' }],
      ]);
    });

    it('gives an empty class name to the messages about an object without a class', () => {
      const bare = Object.assign(Object.create(null) as Record<string, unknown>, { name: 'n' });
      const forbid = { ...options, forbidNonWhitelisted: true, messages: () => '[$target] $property' };

      expect(validateSync(bare, forbid).map(error => error.constraints)).toEqual([
        { [ValidationTypes.WHITELIST]: '[] name' },
      ]);
    });
  });
});
