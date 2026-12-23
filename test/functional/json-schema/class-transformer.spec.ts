import { Exclude, Expose, Type, defaultMetadataStorage } from '@kken94/class-transformer';
import { Allow, ArrayMinSize, IsInt, IsOptional, IsString, MinLength, ValidateNested } from '../../../src';
import type { AnyClass } from '../../../src';
import { targetConstructorToSchema, validationMetadatasToSchemas } from '../../../src/json-schema';
import type { ClassTransformerMetadataStorage, JsonSchema, JsonSchemaOptions } from '../../../src/json-schema';

/** The schema of a class, as the storage of class-transformer says that its plain objects are. */
function schemaOf(target: AnyClass, options: JsonSchemaOptions = {}): JsonSchema {
  return targetConstructorToSchema(target, { classTransformerMetadataStorage: defaultMetadataStorage, ...options });
}

function keysOf(target: AnyClass, options?: JsonSchemaOptions): string[] {
  return Object.keys(schemaOf(target, options).properties ?? {});
}

describe('class-transformer metadata', () => {
  class ValidationError {
    @IsString({ each: true })
    path: string[];

    @IsString({ each: true })
    constraints: string[];
  }

  class ValidationErrorModel {
    @IsString() name: 'ValidationError';

    @ValidateNested({ each: true })
    @Type(() => ValidationError)
    errorList: ValidationError[];

    @ArrayMinSize(1)
    @IsOptional()
    @ValidateNested({ each: true })
    @Type(() => ValidationError)
    anotherErrorList: ValidationError[];
  }

  it('describes nested values as any object without the storage of class-transformer', () => {
    const schemas = validationMetadatasToSchemas({ classes: [ValidationErrorModel] });

    expect(schemas).toEqual({
      ValidationErrorModel: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          errorList: { type: 'array', items: { type: 'object' } },
          anotherErrorList: { type: ['array', 'null'], items: { type: 'object' }, minItems: 1 },
        },
        required: ['name', 'errorList'],
      },
    });
  });

  it('references the class that @Type gives, and describes it too', () => {
    const schemas = validationMetadatasToSchemas({
      classes: [ValidationErrorModel],
      classTransformerMetadataStorage: defaultMetadataStorage,
    });

    expect(schemas).toEqual({
      ValidationErrorModel: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          errorList: { type: 'array', items: { $ref: '#/$defs/ValidationError' } },
          anotherErrorList: { type: ['array', 'null'], items: { $ref: '#/$defs/ValidationError' }, minItems: 1 },
        },
        required: ['name', 'errorList'],
      },
      ValidationError: {
        type: 'object',
        properties: {
          path: { type: 'array', items: { type: 'string' } },
          constraints: { type: 'array', items: { type: 'string' } },
        },
        required: ['path', 'constraints'],
      },
    });
  });

  it('describes a Map as an object, and a Set as an array of unique items', () => {
    class Author {
      @IsString()
      name: string;
    }

    class Post {
      @MinLength(2, { each: true })
      @Type(() => String, { collection: Map })
      userStatus: Map<string, string>;

      @ValidateNested({ each: true })
      @Type(() => Author, { collection: Map })
      authors: Map<string, Author>;

      @ValidateNested({ each: true })
      @Type(() => Author, { collection: Set })
      editors: Set<Author>;
    }

    const options = { classes: [Post], classTransformerMetadataStorage: defaultMetadataStorage };
    expect(validationMetadatasToSchemas(options)).toEqual({
      Post: {
        type: 'object',
        properties: {
          userStatus: { type: 'object', additionalProperties: { type: 'string', minLength: 2 } },
          authors: { type: 'object', additionalProperties: { $ref: '#/$defs/Author' } },
          editors: { type: 'array', uniqueItems: true, items: { $ref: '#/$defs/Author' } },
        },
        required: ['userStatus', 'authors', 'editors'],
      },
      Author: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
    });
  });

  it('describes a record, collection: Object, by the each of the rules', () => {
    class Photo {
      @IsString() title: string;
    }
    class Album {
      @ValidateNested({ each: 'record' }) @Type(() => Photo, { collection: Object }) photos: Record<string, Photo>;
      @IsInt({ each: 'record' }) @Type(() => Number, { collection: Object }) counts: Record<string, number>;
      @IsInt({ each: true }) @Type(() => Number, { collection: Object }) list: Record<string, number>;
    }

    expect(schemaOf(Album).properties).toEqual({
      photos: { type: 'object', additionalProperties: { $ref: '#/$defs/Photo' } },
      counts: { type: 'object', additionalProperties: { type: 'integer' } },
      // The validation refuses a record here, whatever class-transformer makes of it.
      list: { type: 'array', items: { type: 'integer' } },
    });
  });

  it('leaves out the properties that @Exclude() removes', () => {
    class Parent {
      @Allow()
      inherited: unknown;

      @Allow()
      @Exclude()
      inheritedInternal: unknown;

      @Allow()
      excludedInUser: unknown;
    }

    class User extends Parent {
      @IsString()
      id: string;

      @Allow()
      @Exclude()
      internal: unknown;

      @IsOptional()
      @Exclude()
      override excludedInUser: unknown = undefined;
    }

    const options = { classes: [Parent, User], classTransformerMetadataStorage: defaultMetadataStorage };
    expect(validationMetadatasToSchemas(options)).toEqual({
      // @Allow() accepts a missing value.
      Parent: { type: 'object', properties: { inherited: {}, excludedInUser: {} } },
      User: { type: 'object', properties: { inherited: {}, id: { type: 'string' } }, required: ['id'] },
    });
  });

  it('names the properties as @Expose({ name }) does', () => {
    class User {
      @IsString()
      id: string;

      @IsString()
      @Expose({ name: 'domain_id' })
      domainId: string;
    }

    expect(schemaOf(User)).toMatchObject({
      properties: { id: { type: 'string' }, domain_id: { type: 'string' } },
      required: ['id', 'domain_id'],
    });
  });

  it('applies @Exclude() and @Expose() in the direction of the schema', () => {
    class Account {
      @IsString() login: string;
      @IsString() @Exclude({ toPlainOnly: true }) password: string;
      @IsString() @Exclude({ toClassOnly: true }) createdBy: string;
      @IsString() @Expose({ name: 'full_name', toPlainOnly: true }) fullName: string;
    }

    // A request body is turned into the class: what only leaves the class still comes in.
    expect(keysOf(Account)).toEqual(['login', 'password', 'fullName']);
    expect(keysOf(Account, { direction: 'input' })).toEqual(['login', 'password', 'fullName']);
    expect(keysOf(Account, { direction: 'output' })).toEqual(['login', 'createdBy', 'full_name']);
  });

  it('applies @Exclude() and @Expose() of the ancestors in the directions where the nearer ones do not', () => {
    class Account {
      @IsString() @Exclude() role: string;
      @IsString() @Exclude({ toPlainOnly: true }) password: string;
      @IsString() @Expose({ name: 'email_in', toClassOnly: true }) email: string;
    }
    class AccountInput extends Account {
      @IsString() @Exclude({ toPlainOnly: true }) override role = '';
      @IsString() @Exclude({ toClassOnly: true }) override password = '';
      @IsString() @Expose({ name: 'email_out', toPlainOnly: true }) override email = '';
    }

    // class-transformer leaves a property out in a direction where any class excludes it, and takes in each direction
    // the nearest @Expose() that applies there.
    expect(keysOf(AccountInput, { direction: 'input' })).toEqual(['email_in']);
    expect(keysOf(AccountInput, { direction: 'output' })).toEqual(['email_out']);
  });

  it('describes only the exposed properties of a class with @Exclude(), and of its subclasses without their own', () => {
    @Exclude()
    class Secret {
      @IsString() @Expose() id: string;
      @IsString() token: string;
    }
    class Session extends Secret {
      @IsString() user: string;
    }
    @Expose()
    class Debug extends Secret {}

    expect(keysOf(Secret)).toEqual(['id']);
    expect(keysOf(Session)).toEqual(['id']);
    expect(keysOf(Debug)).toEqual(['id', 'token']);
  });

  it('never calls a type function itself: one that needs the value describes any object', () => {
    class Shape {
      @IsString() name: string;
    }
    const received: string[] = [];
    class Drawing {
      @ValidateNested()
      @Type(({ property }) => {
        received.push(property);
        return Shape;
      })
      main: Shape;

      @ValidateNested()
      @Type(({ object }) => (object.isShape === true ? Shape : Drawing))
      chosen: unknown;

      @ValidateNested()
      @Type(({ context }) => (context === undefined ? Shape : Drawing))
      byContext: unknown;
    }

    expect(schemaOf(Drawing).properties).toEqual({
      main: { $ref: '#/$defs/Shape' },
      chosen: { type: 'object' },
      byContext: { type: 'object' },
    });
    // class-transformer calls it, with the name of the property and no value.
    expect(new Set(received)).toEqual(new Set(['main']));
  });

  it('never constructs the declared type for the output', () => {
    let constructed = 0;
    class Child {
      @IsString() name: string;
      constructor(required: { name: string }) {
        constructed++;
        this.name = required.name;
      }
    }
    class Parent {
      @ValidateNested() @Type(() => Child) child: Child;
    }

    expect(schemaOf(Parent, { direction: 'output' }).properties).toEqual({ child: { $ref: '#/$defs/Child' } });
    expect(constructed).toBe(0);
  });

  it('refuses the storage of class-transformer 1.x, whose decorators it would leave out', () => {
    const earlier = { getStrategy: () => 'none' } as unknown as ClassTransformerMetadataStorage;
    const error = new TypeError(
      '@kken94/class-transformer keeps its metadata in a shape that this version of @kken94/class-validator does not ' +
        'know: use versions of the two packages released together.',
    );

    expect(() => schemaOf(ValidationError, { classTransformerMetadataStorage: earlier })).toThrow(error);
    expect(() => validationMetadatasToSchemas({ classTransformerMetadataStorage: earlier })).toThrow(error);
  });
});
