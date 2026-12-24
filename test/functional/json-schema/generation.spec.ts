import {
  Allow,
  ArrayMaxSize,
  ArrayNotContains,
  Contains,
  IS_STRING,
  IsBoolean,
  IsDefined,
  IsEmail,
  IsEmpty,
  IsInstance,
  IsMobilePhone,
  IsMongoId,
  IsNotEmptyObject,
  IsNullable,
  IsObject,
  IsOptional,
  IsString,
  IsUndefinable,
  Length,
  MAX_LENGTH,
  MaxLength,
  Min,
  MinLength,
  NotEquals,
  Validate,
  ValidateBy,
  ValidateIf,
  ValidatePromise,
  ValidatorConstraint,
} from '../../../src';
import type { ValidationArguments, ValidatorConstraintInterface } from '../../../src';
import { JSONSchema, targetConstructorToSchema, validationMetadatasToSchemas } from '../../../src/json-schema';

/** The dialect that the schemas of targetConstructorToSchema declare. */
const DIALECT = 'https://json-schema.org/draft/2020-12/schema';

const TAGS = {
  type: ['array', 'null'],
  items: { type: 'string', maxLength: 20, not: { enum: ['admin'] } },
  maxItems: 5,
};

class User {
  @IsString() id: string;

  @MinLength(5)
  firstName: string;

  @IsOptional()
  @MaxLength(20, { each: true })
  @ArrayMaxSize(5)
  @ArrayNotContains(['admin'])
  tags: string[];

  @IsEmpty() empty: string;

  @IsObject() object: object;

  @IsNotEmptyObject()
  @IsOptional()
  nonEmptyObject: object;

  @Allow()
  any: unknown;
}

class Post {
  static schemaName = 'ChangedPost';

  @IsOptional()
  @IsInstance(User)
  user: User;

  @Length(2, 100)
  @IsOptional()
  title: string;

  @IsBoolean()
  @IsOptional()
  published: true;
}

const USER_SCHEMA = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    firstName: { type: 'string', minLength: 5 },
    tags: TAGS,
    empty: { type: ['string', 'null'], enum: ['', null] },
    object: { type: 'object' },
    nonEmptyObject: { type: ['object', 'null'], minProperties: 1 },
    any: {},
  },
  required: ['id', 'firstName', 'object'],
};

const POST_SCHEMA = {
  type: 'object',
  properties: {
    user: { anyOf: [{ $ref: '#/$defs/User' }, { type: 'null' }] },
    title: { type: ['string', 'null'], minLength: 2, maxLength: 100 },
    published: { type: ['boolean', 'null'] },
  },
};

describe('JSON Schema generation', () => {
  it('describes no class when none is given', () => {
    expect(validationMetadatasToSchemas({ classes: [] })).toEqual({});
  });

  it('combines the rules of each class into a JSON Schema, with the classes they reference', () => {
    expect(validationMetadatasToSchemas({ classes: [Post] })).toEqual({ Post: POST_SCHEMA, User: USER_SCHEMA });
  });

  it('describes one class, with the classes it references in $defs', () => {
    expect(targetConstructorToSchema(Post)).toEqual({ $schema: DIALECT, ...POST_SCHEMA, $defs: { User: USER_SCHEMA } });
    expect(targetConstructorToSchema(User)).toEqual({ $schema: DIALECT, ...USER_SCHEMA });
  });

  it('declares JSON Schema 2020-12 at the root of the schema of one class, and nowhere else', () => {
    const schema = targetConstructorToSchema(Post);

    expect(schema.$schema).toBe(DIALECT);
    expect(schema.$defs?.User?.$schema).toBeUndefined();
    expect(Object.values(validationMetadatasToSchemas({ classes: [Post] })).map(each => each.$schema)).toEqual([
      undefined,
      undefined,
    ]);
  });

  it('lets a @JSONSchema of the class declare another dialect', () => {
    @JSONSchema({ $schema: 'http://json-schema.org/draft-07/schema#' })
    class Legacy {
      @IsString() name: string;
    }

    expect(targetConstructorToSchema(Legacy).$schema).toBe('http://json-schema.org/draft-07/schema#');
  });

  it('accepts null with @IsNullable(), which keeps the property required, and a missing value with @IsUndefinable()', () => {
    class Contact {
      @IsNullable()
      @IsString()
      phone: string | null;

      @IsUndefinable()
      @IsString()
      email?: string;
    }

    const schema = targetConstructorToSchema(Contact);

    expect(schema.required).toEqual(['phone']);
    expect(schema.properties).toEqual({ phone: { type: ['string', 'null'] }, email: { type: 'string' } });
  });

  it('accepts null with @IsOptional(), not with a @ValidateIf() in its place, unless a @JSONSchema() adds it', () => {
    class Order {
      @ValidatePromise()
      @IsOptional()
      @Min(0)
      quantity: unknown;

      // As the migration guide shows: a condition on the property, which holds the promise, in place of @IsOptional().
      @ValidatePromise()
      @ValidateIf((order: Order) => order.reserved != null)
      @Min(0)
      reserved: unknown;

      @JSONSchema({ type: ['number', 'null'] })
      @ValidatePromise()
      @ValidateIf((order: Order) => order.shipped != null)
      @Min(0)
      shipped: unknown;
    }

    const schema = targetConstructorToSchema(Order);

    expect(schema.required).toBeUndefined();
    expect(schema.properties).toEqual({
      quantity: { type: ['number', 'null'], minimum: 0 },
      reserved: { type: 'number', minimum: 0 },
      shipped: { type: ['number', 'null'], minimum: 0 },
    });
  });

  it('names schemas and their references by the schemaNameField option', () => {
    const schemas = validationMetadatasToSchemas({ classes: [Post], schemaNameField: 'schemaName' });
    expect(Object.keys(schemas)).toEqual(['ChangedPost', 'User']);
    expect(schemas.ChangedPost).toEqual(POST_SCHEMA);
  });

  it('sets the prefix of the references by the refPointerPrefix option, a string or a function', () => {
    const prefixed = validationMetadatasToSchemas({ classes: [Post], refPointerPrefix: '#/components/schemas/' });
    expect(prefixed.Post?.properties?.user).toEqual({
      anyOf: [{ $ref: '#/components/schemas/User' }, { type: 'null' }],
    });

    const schema = targetConstructorToSchema(Post, { refPointerPrefix: name => `${name}.schema.json` });
    expect(schema.properties?.user).toEqual({ anyOf: [{ $ref: 'User.schema.json' }, { type: 'null' }] });
    // References out of the document are not bundled in it.
    expect(schema).not.toHaveProperty('$defs');
  });

  it('requires in the output what the rules require, without the storage of class-transformer', () => {
    class Post {
      @IsString() title: string;
      @IsOptional() @IsString() text?: string;
    }

    expect(targetConstructorToSchema(Post, { direction: 'output' }).required).toEqual(['title']);
  });

  it('requires a property that must not be undefined, and one with a rule of the application named anyOf', () => {
    class Post {
      @NotEquals(undefined) title: unknown;
      @NotEquals(null) text: unknown;
      @ValidateBy({ name: 'anyOf', validator: { validate: () => false } }) author: unknown;
    }

    expect(targetConstructorToSchema(Post).required).toEqual(['title', 'author']);
  });

  it('refuses null where @IsDefined() is next to other rules, with skipMissingProperties', () => {
    class Post {
      @IsDefined() @IsString() title: string;
    }

    expect(targetConstructorToSchema(Post, { skipMissingProperties: true })).toMatchObject({
      properties: { title: { type: 'string' } },
      required: ['title'],
    });
  });

  it('marks the required properties as the skipMissingProperties option says', () => {
    class Account {
      @IsDefined()
      @IsString()
      id: string;

      @IsEmail() email: string;

      @IsOptional()
      @MaxLength(20, { each: true })
      tags: string[];
    }

    const schemas = validationMetadatasToSchemas({ classes: [Account] });
    expect(schemas.Account?.required).toEqual(['id', 'email']);
    expect(schemas.Account?.properties).toEqual({
      id: { not: { type: 'null' }, type: 'string' },
      email: { type: 'string', format: 'email' },
      tags: { type: ['array', 'null'], items: { type: 'string', maxLength: 20 } },
    });

    const skipping = validationMetadatasToSchemas({ classes: [Account], skipMissingProperties: true });
    expect(skipping.Account?.required).toEqual(['id']);
    // With skipMissingProperties, null skips every rule but @IsDefined.
    expect(skipping.Account?.properties?.email).toEqual({ type: ['string', 'null'], format: 'email' });
  });

  it('uses additionalConverters over the default ones', () => {
    class Account {
      @IsDefined()
      @IsString()
      id: string;

      @MaxLength(20, { each: true })
      tags: string[];
    }

    const schemas = validationMetadatasToSchemas({
      classes: [Account],
      additionalConverters: {
        [IS_STRING]: { description: 'A string value', type: 'string' },
        [MAX_LENGTH]: meta => ({ type: 'string', maxLength: (meta.constraints[0] as number) - 1 }),
      },
    });
    expect(schemas.Account?.properties).toEqual({
      id: { not: { type: 'null' }, description: 'A string value', type: 'string' },
      tags: { type: 'array', items: { type: 'string', maxLength: 19 } },
    });
  });

  it('converts the rules of a constraint class by its name', () => {
    @ValidatorConstraint()
    class CustomTextLength implements ValidatorConstraintInterface {
      validate(text: string, args: ValidationArguments): boolean {
        const [min, max] = args.constraints as [number, number];
        return text.length > min && text.length < max;
      }
    }

    class Article {
      @Validate(CustomTextLength, [0, 11])
      title: string;
    }

    const schemas = validationMetadatasToSchemas({
      classes: [Article],
      additionalConverters: {
        CustomTextLength: meta => {
          const [min, max] = meta.constraints as [number, number];
          return { type: 'string', minLength: min + 1, maxLength: max - 1 };
        },
      },
    });
    expect(schemas.Article).toEqual({
      type: 'object',
      properties: { title: { type: 'string', minLength: 1, maxLength: 10 } },
      required: ['title'],
    });
  });

  it('passes the options and the context to the converters', () => {
    class Item {
      @IsString() name: string;
    }

    @ValidatorConstraint({ name: 'isItem' })
    class IsItem implements ValidatorConstraintInterface {
      validate(value: unknown): boolean {
        return value instanceof Item;
      }
    }

    class Basket {
      @Validate(IsItem) item: Item;
    }

    const seen: unknown[] = [];
    const schema = targetConstructorToSchema(Basket, {
      additionalConverters: {
        isItem: (meta, options, context) => {
          seen.push(context.target, options.refPointerPrefix, meta.propertyName);
          return context.schemaOf(Item);
        },
      },
    });
    expect(seen).toEqual([Basket, '#/$defs/', 'item']);
    expect(schema.properties?.item).toEqual({ $ref: '#/$defs/Item' });
    expect(schema.$defs).toEqual({
      Item: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
    });
  });

  it('leaves out a rule whose converter returns undefined', () => {
    class Note {
      @MaxLength(5) @IsString() text: string;
    }

    expect(
      targetConstructorToSchema(Note, { additionalConverters: { [IS_STRING]: () => undefined } }).properties,
    ).toEqual({ text: { type: 'string', maxLength: 5 } });
  });

  it('describes the items of a constraint class with each, which the declared type cannot', () => {
    @ValidatorConstraint({ name: 'isShortWord' })
    class IsShortWord implements ValidatorConstraintInterface {
      validate(value: unknown): boolean {
        return typeof value === 'string' && value.length < 5;
      }
    }

    class Sentence {
      @Validate(IsShortWord, { each: true }) words: string[];
    }

    expect(targetConstructorToSchema(Sentence).properties).toEqual({ words: { type: 'array' } });
  });

  it('keeps the $defs that a class schema gives next to the bundled ones', () => {
    class Author {
      @IsString() name: string;
    }

    @JSONSchema({ $defs: { Tag: { type: 'string' } } })
    class Book {
      @IsInstance(Author) author: Author;
    }

    expect(targetConstructorToSchema(Book).$defs).toEqual({
      Tag: { type: 'string' },
      Author: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
    });
  });
});

describe('@JSONSchema', () => {
  @JSONSchema({
    deprecated: true,
    description: 'A User object',
    examples: [{ id: '123' }],
  })
  class Member {
    @JSONSchema({
      default: '1',
      description: 'User ID',
      pattern: '.*',
    })
    @IsMongoId()
    id: string;

    @MaxLength(20, { each: true })
    @ArrayMaxSize(5)
    @JSONSchema({
      items: { description: 'Tag string' },
    })
    @ArrayNotContains(['admin'])
    tags?: string[];

    @JSONSchema(() => ({
      anyOf: [{ type: 'null' }, { type: 'string', const: '' }],
    }))
    @IsEmpty()
    empty?: string;
  }

  const schema = targetConstructorToSchema(Member);

  it('merges the keywords of a class schema into the schema of the class', () => {
    expect(schema.deprecated).toBe(true);
    expect(schema.description).toEqual('A User object');
    expect(schema.examples).toEqual([{ id: '123' }]);
    expect(schema.required).toEqual(['tags']);
    expect(schema.type).toEqual('object');
  });

  it('merges the keywords of a property schema, or replaces the schema with what a function returns', () => {
    expect(schema.properties).toEqual({
      id: {
        type: 'string',
        minLength: 24,
        maxLength: 24,
        default: '1',
        description: 'User ID',
        pattern: '.*',
      },
      tags: {
        type: 'array',
        items: { type: 'string', maxLength: 20, not: { enum: ['admin'] }, description: 'Tag string' },
        maxItems: 5,
      },
      empty: { anyOf: [{ type: 'null' }, { type: 'string', const: '' }] },
    });
  });

  it('decorates accessor fields and getters too', () => {
    class Shapes {
      @JSONSchema({ title: 'Side' })
      @IsString()
      accessor side = '';

      @JSONSchema({ title: 'Label' })
      @IsString()
      get label(): string {
        return this.side;
      }
    }
    expect(targetConstructorToSchema(Shapes).properties).toEqual({
      side: { type: 'string', title: 'Side' },
      label: { type: 'string', title: 'Label' },
    });
  });

  it('cannot decorate members that are not validated', () => {
    const symbol = Symbol('symbol');
    expect(() => {
      class WithMethod {
        // Standard decorators refuse a method at compile time, experimentalDecorators when the class is defined: the
        // cast lets the tests of standard decorators compile.
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- see above.
        @(JSONSchema({ title: 'Method' }) as any)
        method(): void {}
      }
      return WithMethod;
    }).toThrow('@JSONSchema() cannot decorate the method method');
    expect(() => {
      class WithStatic {
        @JSONSchema({ title: 'Static' }) static value: string;
      }
      return WithStatic;
    }).toThrow('@JSONSchema() cannot decorate the static member value');
    expect(() => {
      class WithSymbol {
        @JSONSchema({ title: 'Symbol' }) [symbol]: string;
      }
      return WithSymbol;
    }).toThrow('@JSONSchema() cannot decorate the symbol-named member Symbol(symbol)');
  });

  it('applies the schemas of one member in the order the decorators run, from the bottom up', () => {
    class Ordered {
      @JSONSchema({ title: 'Top', description: 'Top' })
      @JSONSchema({ title: 'Bottom' })
      @IsString()
      value: string;
    }
    expect(targetConstructorToSchema(Ordered).properties?.value).toEqual({
      type: 'string',
      title: 'Top',
      description: 'Top',
    });
  });

  it('gives a function a copy of the schema and the options', () => {
    let received: unknown;
    class Copied {
      @JSONSchema((schema, options) => {
        received = options.schemaNameField;
        schema.type = 'number';
        return schema;
      })
      @IsString()
      value: string;
    }
    expect(targetConstructorToSchema(Copied).properties?.value).toEqual({ type: 'number' });
    expect(received).toBe('name');
  });
});

it('takes classes, which a cycle of imports can leave undefined', () => {
  const missing = undefined as unknown as new () => object;
  expect(() => targetConstructorToSchema(missing)).toThrow(
    new TypeError('targetConstructorToSchema() takes a class, not undefined.'),
  );
  expect(() => validationMetadatasToSchemas({ classes: [missing] })).toThrow(
    new TypeError('validationMetadatasToSchemas() takes a class, not undefined.'),
  );
});

describe('inherited rules', () => {
  @JSONSchema({
    description: 'Contains email, password and phone',
    title: 'Base object',
  })
  class BaseContent {
    @JSONSchema({
      default: 'some@email.com',
    })
    @IsDefined()
    @IsEmail()
    email: string;

    @JSONSchema({
      description: 'Password field',
      title: 'Password',
    })
    @IsString()
    @IsOptional()
    password: string;

    @IsDefined()
    @IsMobilePhone('fi-FI')
    phone: string;
  }

  @JSONSchema({
    title: 'User object',
  })
  class Person extends BaseContent {
    @MinLength(10)
    @MaxLength(20)
    name: string;

    @JSONSchema({
      description: 'Password field - required!',
    })
    @MinLength(20)
    @IsDefined()
    override password = '';

    @JSONSchema({
      title: 'Mobile phone number',
    })
    @IsOptional()
    override phone = '';

    @Contains('hello') welcome: string;
  }

  class Admin extends Person {}

  const PERSON_PROPERTIES = {
    email: { not: { type: 'null' }, type: 'string', format: 'email', default: 'some@email.com' },
    // The class decorates the password, so the @IsOptional() of the parent no longer applies: @IsString() still does.
    password: { type: 'string', not: { type: 'null' }, minLength: 20, description: 'Password field - required!' },
    phone: { type: ['string', 'null'], title: 'Mobile phone number' },
    name: { type: 'string', minLength: 10, maxLength: 20 },
    welcome: { type: 'string', pattern: 'hello' },
  };

  it('combines the rules of a class with those it inherits, the inherited properties first', () => {
    const schemas = validationMetadatasToSchemas({ classes: [BaseContent, Person] });

    expect(schemas.BaseContent).toEqual({
      type: 'object',
      description: 'Contains email, password and phone',
      title: 'Base object',
      properties: {
        email: { not: { type: 'null' }, type: 'string', format: 'email', default: 'some@email.com' },
        password: { type: ['string', 'null'], description: 'Password field', title: 'Password' },
        phone: { not: { type: 'null' }, type: 'string' },
      },
      required: ['phone'],
    });

    expect(schemas.Person).toEqual({
      type: 'object',
      title: 'User object',
      properties: PERSON_PROPERTIES,
      required: ['password', 'phone', 'name', 'welcome'],
    });
    expect(Object.keys(schemas.Person?.properties ?? {})).toEqual(['email', 'password', 'phone', 'name', 'welcome']);
  });

  it('applies the inherited @IsDefined() with skipMissingProperties', () => {
    const schemas = validationMetadatasToSchemas({ classes: [BaseContent, Person], skipMissingProperties: true });

    expect(schemas.BaseContent?.required).toEqual(['phone']);
    // Its phone is optional, but a new instance has one that fails the rules.
    expect(schemas.Person?.required).toEqual(['password', 'phone']);
  });

  it('lists the properties from the root of the hierarchy down', () => {
    class Root {
      @IsString() root: string;
    }
    class Middle extends Root {
      @IsString() middle: string;
    }
    class Leaf extends Middle {
      @IsString() leaf: string;
    }

    expect(Object.keys(targetConstructorToSchema(Leaf).properties ?? {})).toEqual(['root', 'middle', 'leaf']);
  });

  it('describes a subclass without rules of its own, without the class schema of its parent', () => {
    expect(targetConstructorToSchema(Admin)).toEqual({
      $schema: DIALECT,
      type: 'object',
      properties: PERSON_PROPERTIES,
      required: ['password', 'phone', 'name', 'welcome'],
    });
  });
});
