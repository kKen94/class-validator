import { Allow, ArrayMinSize, IsOptional, IsString, MinLength, ValidateNested } from '../../../src';
import { targetConstructorToSchema, validationMetadatasToSchemas } from '../../../src/json-schema';
import { FakeTransformerStorage } from './fake-class-transformer';

// An integration test with @kken94/class-transformer follows once it is published; until then a stand-in storage
// answers as its defaultMetadataStorage does.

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
    errorList: ValidationError[];

    @ArrayMinSize(1)
    @IsOptional()
    @ValidateNested({ each: true })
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
    const storage = new FakeTransformerStorage()
      .type(ValidationErrorModel, 'errorList', () => ValidationError)
      .type(ValidationErrorModel, 'anotherErrorList', () => ValidationError);
    const schemas = validationMetadatasToSchemas({
      classes: [ValidationErrorModel],
      classTransformerMetadataStorage: storage,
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
      userStatus: Map<string, string>;

      @ValidateNested({ each: true })
      authors: Map<string, Author>;

      @ValidateNested({ each: true })
      editors: Set<Author>;
    }

    const storage = new FakeTransformerStorage()
      .type(Post, 'userStatus', () => String, { collection: Map })
      .type(Post, 'authors', () => Author, { collection: Map })
      .type(Post, 'editors', () => Author, { collection: Set });

    expect(validationMetadatasToSchemas({ classes: [Post], classTransformerMetadataStorage: storage })).toEqual({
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

  it('leaves out the properties that @Exclude() removes', () => {
    class Parent {
      @Allow()
      inherited: unknown;

      @Allow()
      inheritedInternal: unknown;

      @Allow()
      excludedInUser: unknown;
    }

    class User extends Parent {
      @IsString()
      id: string;

      @Allow()
      internal: unknown;

      @IsOptional()
      override excludedInUser: unknown = undefined;
    }

    const storage = new FakeTransformerStorage()
      .exclude(Parent, 'inheritedInternal')
      .exclude(User, 'internal')
      .exclude(User, 'excludedInUser');

    expect(validationMetadatasToSchemas({ classes: [Parent, User], classTransformerMetadataStorage: storage })).toEqual(
      {
        // @Allow() accepts a missing value.
        Parent: { type: 'object', properties: { inherited: {}, excludedInUser: {} } },
        User: { type: 'object', properties: { inherited: {}, id: { type: 'string' } }, required: ['id'] },
      },
    );
  });

  it('names the properties as @Expose({ name }) does', () => {
    class User {
      @IsString()
      id: string;

      @IsString()
      domainId: string;
    }

    const storage = new FakeTransformerStorage().expose(User, 'domainId', { name: 'domain_id' });

    expect(validationMetadatasToSchemas({ classes: [User], classTransformerMetadataStorage: storage })).toEqual({
      User: {
        type: 'object',
        properties: { id: { type: 'string' }, domain_id: { type: 'string' } },
        required: ['id', 'domain_id'],
      },
    });
  });

  it('applies @Exclude() and @Expose() in the direction of the schema', () => {
    class Account {
      @IsString() login: string;
      @IsString() password: string;
      @IsString() createdBy: string;
      @IsString() fullName: string;
    }

    const storage = new FakeTransformerStorage()
      .exclude(Account, 'password', { toPlainOnly: true })
      .exclude(Account, 'createdBy', { toClassOnly: true })
      .expose(Account, 'fullName', { name: 'full_name', toPlainOnly: true });
    const keys = (direction?: 'input' | 'output'): string[] =>
      Object.keys(
        targetConstructorToSchema(Account, { classTransformerMetadataStorage: storage, direction }).properties ?? {},
      );

    // A request body is turned into the class: what only leaves the class still comes in.
    expect(keys()).toEqual(['login', 'password', 'fullName']);
    expect(keys('input')).toEqual(['login', 'password', 'fullName']);
    expect(keys('output')).toEqual(['login', 'createdBy', 'full_name']);
  });

  it('applies @Exclude() and @Expose() of the ancestors in the directions where the nearer ones do not', () => {
    class Account {
      @IsString() role: string;
      @IsString() password: string;
      @IsString() email: string;
    }
    class AccountInput extends Account {}

    // class-transformer leaves a property out in a direction where any class excludes it, and takes in each direction
    // the nearest @Expose() that applies there.
    const storage = new FakeTransformerStorage()
      .exclude(Account, 'role')
      .exclude(AccountInput, 'role', { toPlainOnly: true })
      .exclude(Account, 'password', { toPlainOnly: true })
      .exclude(AccountInput, 'password', { toClassOnly: true })
      .expose(Account, 'email', { name: 'email_in', toClassOnly: true })
      .expose(AccountInput, 'email', { name: 'email_out', toPlainOnly: true });
    const keys = (direction: 'input' | 'output'): string[] =>
      Object.keys(
        targetConstructorToSchema(AccountInput, { classTransformerMetadataStorage: storage, direction }).properties ??
          {},
      );

    expect(keys('input')).toEqual(['email_in']);
    expect(keys('output')).toEqual(['email_out']);
  });

  it('describes only the exposed properties of a class with @Exclude()', () => {
    class Secret {
      @IsString() id: string;
      @IsString() token: string;
    }

    const storage = new FakeTransformerStorage().exclude(Secret).expose(Secret, 'id');

    expect(targetConstructorToSchema(Secret, { classTransformerMetadataStorage: storage }).properties).toEqual({
      id: { type: 'string' },
    });
  });

  it('describes only the exposed properties of a subclass of a class with @Exclude(), unless it has its own', () => {
    class Secret {
      @IsString() id: string;
      @IsString() token: string;
    }
    class Session extends Secret {
      @IsString() user: string;
    }
    class Debug extends Secret {}

    const storage = new FakeTransformerStorage().exclude(Secret).expose(Secret, 'id').expose(Debug);
    const keys = (target: typeof Secret): string[] =>
      Object.keys(targetConstructorToSchema(target, { classTransformerMetadataStorage: storage }).properties ?? {});

    expect(keys(Session)).toEqual(['id']);
    expect(keys(Debug)).toEqual(['id', 'token']);
  });

  it('describes the subtypes of a discriminator, each with its value of the property', () => {
    class Dog {
      @IsString() bark: string;
    }
    class Cat {
      @IsOptional() @IsString() meow: string;
    }
    class Owner {
      @ValidateNested()
      pet: Dog | Cat;
    }

    const storage = new FakeTransformerStorage().type(Owner, 'pet', () => Object, {
      discriminator: {
        property: 'kind',
        subTypes: [
          { name: 'dog', value: Dog },
          { name: 'cat', value: Cat },
        ],
      },
    });

    const schema = targetConstructorToSchema(Owner, { classTransformerMetadataStorage: storage });
    expect(schema.properties?.pet).toEqual({
      oneOf: [
        { $ref: '#/$defs/Dog', properties: { kind: { const: 'dog' } }, required: ['kind'] },
        { $ref: '#/$defs/Cat', properties: { kind: { const: 'cat' } }, required: ['kind'] },
      ],
      discriminator: { propertyName: 'kind', mapping: { dog: '#/$defs/Dog', cat: '#/$defs/Cat' } },
    });
    expect(Object.keys(schema.$defs ?? {})).toEqual(['Dog', 'Cat']);
  });

  it('maps the values of a discriminator to references only, so not with the inline option', () => {
    class Dog {
      @IsString() bark: string;
    }
    class Cat {
      @IsOptional() @IsString() meow: string;
    }
    class Owner {
      @ValidateNested()
      pet: Dog | Cat;
    }

    const storage = new FakeTransformerStorage().type(Owner, 'pet', () => Object, {
      discriminator: {
        property: 'kind',
        subTypes: [
          { name: 'dog', value: Dog },
          { name: 'cat', value: Cat },
        ],
      },
    });

    const schema = targetConstructorToSchema(Owner, { classTransformerMetadataStorage: storage, inline: true });
    expect(schema).toEqual({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: {
        pet: {
          oneOf: [
            {
              type: 'object',
              properties: { bark: { type: 'string' }, kind: { const: 'dog' } },
              required: ['bark', 'kind'],
            },
            {
              type: 'object',
              properties: { meow: { type: ['string', 'null'] }, kind: { const: 'cat' } },
              required: ['kind'],
            },
          ],
          discriminator: { propertyName: 'kind' },
        },
      },
      required: ['pet'],
    });
  });

  it('gives a type function the arguments class-transformer gives, and survives one that throws', () => {
    class Shape {
      @IsString() name: string;
    }
    class Drawing {
      @ValidateNested() main: Shape;
      @ValidateNested() broken: Shape;
    }

    const received: unknown[] = [];
    const storage = new FakeTransformerStorage()
      .type(Drawing, 'main', options => {
        received.push(options);
        return Shape;
      })
      .type(Drawing, 'broken', options => (options.object.kind as { type: unknown }).type);

    const schema = targetConstructorToSchema(Drawing, { classTransformerMetadataStorage: storage });
    expect(received).toEqual([{ newObject: undefined, object: {}, property: 'main' }]);
    expect(schema.properties).toEqual({ main: { $ref: '#/$defs/Shape' }, broken: { type: 'object' } });
  });

  it('never constructs the declared type', () => {
    let constructed = 0;
    class Child {
      @IsString() name: string;
      constructor(required: { name: string }) {
        constructed++;
        this.name = required.name;
      }
    }
    class Parent {
      @ValidateNested() child: Child;
    }

    const storage = new FakeTransformerStorage().type(Parent, 'child', () => Child, {}, Child);
    expect(targetConstructorToSchema(Parent, { classTransformerMetadataStorage: storage }).properties).toEqual({
      child: { $ref: '#/$defs/Child' },
    });
    expect(constructed).toBe(0);
  });
});
