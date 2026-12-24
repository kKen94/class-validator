import { Expose, Transform, defaultMetadataStorage, plainToInstance } from '@kken94/class-transformer';
import {
  Allow,
  AllowIf,
  AnyOf,
  ArrayMaxSize,
  ArrayNotEmpty,
  Equals,
  EqualsProperty,
  IsArray,
  IsBoolean,
  IsDefined,
  IsEmail,
  IsIn,
  IsInt,
  IsNullable,
  IsNumber,
  IsOptional,
  IsString,
  IsTuple,
  IsUndefinable,
  Max,
  Min,
  MinLength,
  Validate,
  ValidateBy,
  ValidateEach,
  ValidateIf,
  ValidateNested,
  ValidateObject,
  ValidatorConstraint,
  registerDecorator,
  validateSync,
} from '../../../src';
import type { MemberDecorator, ValidatorConstraintInterface } from '../../../src';
import {
  JSONSchema,
  type JsonSchema,
  type JsonSchemaOptions,
  targetConstructorToSchema,
  validationMetadatasToSchemas,
} from '../../../src/json-schema';
import { PickType } from '../../../src/mapped-types';

const inputOf = (cls: new () => object, options: JsonSchemaOptions = {}) =>
  targetConstructorToSchema(cls, { classTransformerMetadataStorage: defaultMetadataStorage, ...options });

/** A class with one property, which has a value from the start. */
function classWith(initial: unknown, ...decorators: MemberDecorator[]): new () => object {
  const [first = Allow(), second = Allow(), third = Allow()] = decorators;
  class Holder {
    @first @second @third value: unknown = initial;
  }
  return Holder;
}

describe('the defaults of a class in the schemas of the input', () => {
  const nested = { each: true };

  it.each<[string, unknown, MemberDecorator[]]>([
    ['a number', 1, [IsInt(), Min(1)]],
    ['a number below its minimum', 0, [IsInt(), Min(18)]],
    ['an empty string', '', [IsString()]],
    ['an empty string for an email', '', [IsEmail()]],
    ['an empty string for a length', '', [IsString(), MinLength(1)]],
    ['false', false, [IsBoolean()]],
    ['a value of a list', 'draft', [IsIn(['draft', 'published'])]],
    ['a value that is there', 'a', [IsDefined()]],
    ['a value of the wrong type', '1', [IsInt()]],
    ['an empty array', [], [IsArray(), ArrayMaxSize(10)]],
    ['an empty array that needs items', [], [IsArray(), ArrayNotEmpty()]],
    ['an empty array of strings', [], [IsString({ each: true })]],
    ['an empty array of objects', [], [ValidateNested(nested)]],
    ['an empty array for one object', [], [ValidateNested()]],
    ['an empty array of lists', [], [ValidateEach([IsArray(), IsNumber({}, { each: true })])]],
    ['an empty array for a record', [], [IsString({ each: 'record' })]],
    ['a string for a list', 'a', [IsString({ each: true })]],
    ['the second alternative', 'a', [AnyOf([IsInt(), IsString()])]],
    ['an alternative of a list', [], [AnyOf([IsString(), IsString({ each: true })])]],
    ['no alternative', true, [AnyOf([IsInt(), IsString()])]],
    ['a tuple that needs its items', [], [IsTuple([IsInt(), IsInt()])]],
    ['a tuple whose items may be missing', [], [IsTuple([[IsOptional(), IsInt()]])]],
    ['a string for a tuple', 'a', [IsTuple([[IsOptional(), IsInt()]])]],
    ['a value that may be null', 'a', [IsNullable(), IsString()]],
  ])('follow the validation of a body without the key: %s', (_name, initial, decorators) => {
    const cls = classWith(initial, ...decorators);
    const isValid = validateSync(plainToInstance(cls, {})).length === 0;
    const { required, properties } = inputOf(cls);
    const value = properties?.value as JsonSchema;

    expect(required).toEqual(isValid ? undefined : ['value']);
    expect(value.default).toEqual(isValid ? initial : undefined);
  });

  it('are about the rules of the groups', () => {
    class User {
      @IsInt({ always: true }) @Min(18, { groups: ['adult'] }) age = 0;
    }

    expect(inputOf(User, { groups: ['child'] })).toMatchObject({
      properties: { age: { type: 'integer', default: 0 } },
    });
    expect(inputOf(User, { groups: ['child'] }).required).toBeUndefined();
    expect(inputOf(User, { groups: ['adult'] }).required).toEqual(['age']);
    expect(inputOf(User, { groups: ['adult'] }).properties?.age).not.toHaveProperty('default');
  });

  it('go to an optional property too, and never to the output', () => {
    class Search {
      @IsOptional() @IsInt() page = 1;
      @IsUndefinable() @IsInt() @Max(100) size = 50;
      @IsString() note = '';
    }

    expect(inputOf(Search)).toEqual({
      $schema: expect.any(String),
      type: 'object',
      properties: {
        page: { type: ['integer', 'null'], default: 1 },
        size: { type: 'integer', maximum: 100, default: 50 },
        note: { type: 'string', default: '' },
      },
    });
    const output = inputOf(Search, { direction: 'output' });
    expect(output.required).toEqual(['note']);
    expect(JSON.stringify(output)).not.toContain('default');
  });

  it('leave out a placeholder that fails the rules, as a body without the key does', () => {
    class Search {
      @IsInt() @Min(1) page = 1;
      @IsString() note = '';
      @IsEmail() email = '';
      // The condition holds for a property that is not there, while class-transformer keeps the one of the class.
      @IsOptional() @Min(1) size = 0;
    }

    const { properties, required } = targetConstructorToSchema(Search);
    expect(properties?.page).toEqual({ type: 'integer', minimum: 1, default: 1 });
    expect(required).toEqual(['email', 'size']);
    expect(validateSync(plainToInstance(Search, {})).map(error => error.property)).toEqual(['email', 'size']);
  });

  it('leave out a value that passes only some rules of an alternative, and a tuple that lacks an item', () => {
    class Search {
      @AnyOf([[IsString(), MinLength(3)], IsInt()]) term = 'a';
      @IsTuple([[IsOptional(), IsInt()], IsInt()]) range: unknown[] = [];
    }

    const { properties, required } = targetConstructorToSchema(Search);
    expect(required).toEqual(['term', 'range']);
    expect(JSON.stringify(properties)).not.toContain('default');
    expect(validateSync(new Search()).map(error => error.property)).toEqual(['term', 'range']);
  });

  it('are at the place of the property in the plain object', () => {
    class Search {
      @IsInt() @Expose({ name: 'p' }) page = 1;
      @IsInt() @Expose({ path: ['window', 'size'] }) size = 20;
    }

    const schema = inputOf(Search);
    expect(schema.required).toBeUndefined();
    expect(schema.properties).toEqual({
      p: { type: 'integer', default: 1 },
      window: { type: 'object', properties: { size: { type: 'integer', default: 20 } } },
    });
    expect(validateSync(plainToInstance(Search, {}))).toEqual([]);
  });

  it('are the values of the instance, where a @Transform() reads another one from the body', () => {
    class Product {
      @IsInt() @Transform(({ value }) => Number(value) * 100) cents = 500;
      @IsInt() @Transform(({ value }) => Number(value) * 100) @JSONSchema({ default: 5 }) price = 500;
    }

    expect(plainToInstance(Product, { price: 5 })).toEqual({ cents: 500, price: 500 });
    expect(inputOf(Product).properties).toMatchObject({ cents: { default: 500 }, price: { default: 5 } });
  });

  it('are those of the new instances of a mapped type', () => {
    class Search {
      @IsInt() page = 1;
      @IsString() text: string;
    }
    class Page extends PickType(Search, ['page']) {}

    const isValid = validateSync(plainToInstance(Page, {})).length === 0;
    expect(isValid).toBe(true);
    expect(inputOf(Page)).toMatchObject({ properties: { page: { type: 'integer', default: 1 } } });
    expect(inputOf(Page).required).toBeUndefined();
  });

  it('let the property be null where class-transformer takes null for a missing value', () => {
    class Search {
      @IsInt() page = 1;
    }

    const schema = inputOf(Search, { classTransformerOptions: { exposeNullFields: false } });
    expect(schema.properties?.page).toEqual({ type: ['integer', 'null'], default: 1 });
    expect(validateSync(plainToInstance(Search, { page: null }, { exposeNullFields: false }))).toEqual([]);
  });

  it('leave a property with any other value as it is', () => {
    class Values {
      @IsDefined() none = null;
      @IsDefined() date = new Date(0);
      @IsDefined() object = {};
      @IsDefined() list = ['a'];
      @IsDefined() infinite = Infinity;
      @IsDefined() big = 1n;
    }

    const schema = inputOf(Values);
    expect(schema.required).toEqual(['none', 'date', 'object', 'list', 'infinite', 'big']);
    expect(JSON.stringify(schema)).not.toContain('default');
  });

  it('give no value of a getter, which is not called', () => {
    const read = jest.fn(() => 'a');
    class User {
      @IsString()
      get name(): string {
        return read();
      }
    }

    expect(inputOf(User).required).toEqual(['name']);
    expect(read).not.toHaveBeenCalled();
  });

  it('come from one instance for each class, made only for a property that could use it', () => {
    let made = 0;
    class Tag {
      @IsString() name = '';
      @IsInt() rank = 0;
      constructor() {
        made++;
      }
    }
    class Post {
      @ValidateNested() first: Tag;
    }
    class Pair {
      @IsString() text: string;
      @ValidateBy({ name: 'isSlug', validator: { validate: () => true } }) slug = 'a';
      constructor() {
        made += 100;
      }
    }

    validationMetadatasToSchemas({ classes: [Post, Tag], inline: true });
    expect(made).toBe(1);
    inputOf(Tag, { direction: 'output' });
    expect(made).toBe(1);
    inputOf(classWithCustomRuleOnly());
    expect(made).toBe(1);
    expect(inputOf(Pair).required).toEqual(['text', 'slug']);

    function classWithCustomRuleOnly(): new () => object {
      class Custom {
        @ValidateBy({ name: 'isSlug', validator: { validate: () => true } }) slug = 'a';
        constructor() {
          made++;
        }
      }
      return Custom;
    }
  });

  it('are none when the constructor throws', () => {
    class Search {
      @IsInt() page = 1;
      constructor(options: { page: number }) {
        this.page = options.page;
      }
    }

    const schema = targetConstructorToSchema(Search);
    expect(schema.required).toEqual(['page']);
    expect(schema.properties).toEqual({ page: { type: 'integer' } });
  });

  it('run no code of the application but the constructor', () => {
    const run = jest.fn(() => true);
    @ValidatorConstraint()
    class IsUnique implements ValidatorConstraintInterface {
      validate = run;
    }
    const message = (): string => String(run());
    class User {
      // A custom rule may have the name of one of this package.
      @ValidateBy({ name: 'isString', validator: { validate: run } }) custom = 'a';
      @Validate(IsUnique) unique = 'a';
      @AnyOf([IsInt(), Validate(IsUnique)]) either = 'a';
      @AnyOf([IsInt(), ValidateBy({ name: 'mine', validator: { validate: run } })]) other = 'a';
      @IsString() @ValidateBy({ validator: { validate: () => Promise.resolve(run()) }, async: true }) free = 'a';
      registered = 'a';
      @ValidateIf(run) @IsString() conditional = 'a';
      @AllowIf(run) @IsString() allowed = 'a';
      @IsString({ validateIf: run }) option = 'a';
      @Min(18, { message }) age = 0;
      @AnyOf([IsInt({ message }), IsEmail({}, { message })], { message }) contact = '';
    }
    registerDecorator({ name: 'isString', target: User, propertyName: 'registered', validator: { validate: run } });
    @ValidateObject({ validate: run }, { properties: ['page'] })
    class Search {
      @IsInt() page = 1;
    }

    const schema = inputOf(User);
    expect(schema.required).toEqual(['custom', 'unique', 'either', 'other', 'free', 'age', 'contact', 'registered']);
    expect(JSON.stringify(schema)).not.toContain('default');
    expect(inputOf(Search).properties).toEqual({ page: { type: 'integer', default: 1 } });
    expect(run).not.toHaveBeenCalled();
  });

  it('leave out a value that is compared with another property, which the body may change', () => {
    class Account {
      @IsString() password = '';
      @EqualsProperty('password') confirmation = '';
    }

    expect(validateSync(plainToInstance(Account, {}))).toEqual([]);
    expect(validateSync(plainToInstance(Account, { password: 'secret' }))).toHaveLength(1);
    expect(inputOf(Account)).toMatchObject({ properties: { confirmation: {} } });
    expect(inputOf(Account).required).toBeUndefined();
    expect(inputOf(Account).properties?.confirmation).not.toHaveProperty('default');
  });

  it('leave a property out of required when the one it equals may be missing', () => {
    class Account {
      @IsOptional() @IsString() password?: string;
      @EqualsProperty('password') confirmation: unknown;
      @IsString() @EqualsProperty('password') typed: unknown;
    }

    expect(validateSync(plainToInstance(Account, {})).map(error => error.property)).toEqual(['typed']);
    expect(inputOf(Account).required).toEqual(['typed']);
  });

  it('give way to a default of @JSONSchema(), which makes the property optional in the input', () => {
    class Search {
      @IsInt() @JSONSchema({ default: 10 }) page = 1;
      @IsInt() @JSONSchema({ default: 20 }) size: number;
      @IsInt() @JSONSchema(schema => ({ ...schema, default: 30 })) limit: number;
      @Equals('a') @JSONSchema({ description: 'A kind' }) kind: string;
    }

    const schema = inputOf(Search);
    expect(schema.required).toEqual(['kind']);
    expect(schema.properties).toMatchObject({ page: { default: 10 }, size: { default: 20 }, limit: { default: 30 } });
    expect(inputOf(Search, { direction: 'output' }).required).toEqual(['page', 'size', 'limit', 'kind']);
  });
});
