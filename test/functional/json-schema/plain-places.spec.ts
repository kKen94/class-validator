import {
  Exclude,
  Expose,
  Type,
  defaultMetadataStorage,
  instanceToPlain,
  plainToInstance,
  snakeCaseNaming,
} from '@kken94/class-transformer';
import type { ClassTransformOptions } from '@kken94/class-transformer';
import {
  AnyOf,
  Equals,
  IsDefined,
  IsIn,
  IsInt,
  IsNotIn,
  IsNullable,
  IsOptional,
  IsString,
  IsUndefinable,
  MaxLength,
  MinLength,
  ValidateIf,
  ValidateNested,
  validateSync,
} from '../../../src';
import type { AnyClass } from '../../../src';
import { targetConstructorToSchema, validationMetadatasToSchemas } from '../../../src/json-schema';
import type { ClassTransformerOptions, JsonSchema, JsonSchemaOptions } from '../../../src/json-schema';

/** The schema of a class, as the storage of class-transformer says that its plain objects are. */
function schemaOf(target: AnyClass, options: JsonSchemaOptions = {}): JsonSchema {
  return targetConstructorToSchema(target, { classTransformerMetadataStorage: defaultMetadataStorage, ...options });
}

describe('the places of the properties in plain objects', () => {
  class Account {
    @IsString() login = 'ada';
    @IsString() @Expose({ name: 'e_mail', groups: ['admin'] }) email = 'ada@example.com';
    @IsInt() @Expose({ since: 2 }) quota = 5;
    @IsString() @Exclude({ toPlainOnly: true }) password = 'secret';
    @IsString() _cache = 'hidden';
    @IsString() displayName = 'Ada';
  }
  // Without its group, email is in no plain object.
  const all = ['login', 'quota', '_cache', 'displayName'];

  // Each option leaves out or names some properties: the schema of the output lists what instanceToPlain writes.
  it.each<[string, ClassTransformerOptions, string[]]>([
    ['no option', {}, all],
    ['groups', { groups: ['admin'] }, ['login', 'e_mail', 'quota', '_cache', 'displayName']],
    ['version', { version: 1 }, ['login', '_cache', 'displayName']],
    ['strategy', { strategy: 'excludeAll' }, ['quota']],
    ['excludeExtraneousValues', { excludeExtraneousValues: true }, ['quota']],
    ['excludePrefixes', { excludePrefixes: ['_'] }, ['login', 'quota', 'displayName']],
  ])('are those that class-transformer gives with %s', (_, classTransformerOptions, expected) => {
    const schema = schemaOf(Account, { classTransformerOptions, direction: 'output' });

    expect(Object.keys(schema.properties ?? {})).toEqual(expected);
    expect(schema.required).toEqual(expected);
    expect(Object.keys(instanceToPlain(new Account(), classTransformerOptions as ClassTransformOptions))).toEqual(
      expected,
    );
  });

  it('are named by the naming policy, below the names of @Expose()', () => {
    const classTransformerOptions = { groups: ['admin'], namingPolicy: snakeCaseNaming };
    const names = ['login', 'e_mail', 'quota', '_cache', 'display_name'];

    expect(schemaOf(Account, { classTransformerOptions, direction: 'output' }).required).toEqual(names);
    expect(Object.keys(instanceToPlain(new Account(), classTransformerOptions))).toEqual(names);
  });

  it('are the names of the class with ignoreDecorators, which drops every decorator of class-transformer', () => {
    const classTransformerOptions = { ignoreDecorators: true };
    const schema = schemaOf(Account, { classTransformerOptions, direction: 'output' });

    expect(Object.keys(schema.properties ?? {})).toEqual(Object.keys(new Account()));
    expect(Object.keys(instanceToPlain(new Account(), classTransformerOptions))).toEqual(Object.keys(new Account()));
  });

  it('are those that plainToInstance reads for the input', () => {
    const classTransformerOptions = { groups: ['admin'], version: 1, namingPolicy: snakeCaseNaming };
    const names = Object.keys(schemaOf(Account, { classTransformerOptions }).properties ?? {});
    expect(names).toEqual(['login', 'e_mail', 'password', '_cache', 'display_name']);

    const sent = plainToInstance(
      Account,
      Object.fromEntries([...names, 'quota'].map(name => [name, 'sent'])),
      classTransformerOptions,
    );
    expect(sent).toEqual({
      login: 'sent',
      email: 'sent',
      quota: 5,
      password: 'sent',
      _cache: 'sent',
      displayName: 'sent',
    });
  });

  it('may be left empty in the output by the condition of @Exclude(), and are filled in the input', () => {
    class User {
      @IsString() name: string;
      @IsString() @Exclude({ if: ({ context }) => context !== 'admin' }) email: string;
    }
    const user = Object.assign(new User(), { name: 'Ada', email: 'ada@example.com' });

    const output = schemaOf(User, { direction: 'output' });
    expect(Object.keys(output.properties ?? {})).toEqual(['name', 'email']);
    expect(output.required).toEqual(['name']);
    expect(instanceToPlain(user)).toEqual({ name: 'Ada' });
    // The rules refuse a missing value, whatever left it out.
    expect(schemaOf(User).required).toEqual(['name', 'email']);
  });

  it('have the names of the naming policy without the storage, in properties and in required', () => {
    class Visit {
      @IsString() userId: string;
      @IsInt() loginCount: number;
      @IsOptional() @IsString() displayName?: string;
    }
    const classTransformerOptions = { namingPolicy: snakeCaseNaming };

    expect(targetConstructorToSchema(Visit, { classTransformerOptions })).toMatchObject({
      properties: { user_id: { type: 'string' }, login_count: { type: 'integer' }, display_name: {} },
      required: ['user_id', 'login_count'],
    });
    expect(
      Object.keys(validationMetadatasToSchemas({ classes: [Visit], classTransformerOptions }).Visit?.properties ?? {}),
    ).toEqual(['user_id', 'login_count', 'display_name']);
  });

  describe('that the naming policy gives to two properties', () => {
    // A policy that ignores case, so that two properties get one name.
    const namingPolicy = { ...snakeCaseNaming, toPlain: (name: string) => name.toLowerCase() };
    const classTransformerOptions = { namingPolicy };

    class Clash {
      @IsString() userId = 'a';
      @IsString() userID = 'b';
    }
    class Typed {
      @IsString() @Type(() => String) userId = 'a';
      @IsString() userID = 'b';
    }
    class Named {
      @IsString() @Expose({ name: 'userid' }) owner = 'a';
      @IsString() userId = 'b';
    }

    // class-transformer has a decorator of none of the two properties, of one of them, and the name of one.
    it.each<[new () => object, string, string]>([
      [Clash, 'userId', 'userID'],
      [Typed, 'userId', 'userID'],
      [Named, 'owner', 'userId'],
    ])('throw the error of instanceToPlain, in both directions: %p', (target, first, second) => {
      const error = new TypeError(
        `The properties ${first} and ${second} of ${target.name} take one place in plain objects, userid: give one ` +
          'of them another name or path with @Expose.',
      );

      expect(() => instanceToPlain(new target(), classTransformerOptions)).toThrow(error);
      for (const direction of ['input', 'output'] as const) {
        expect(() => schemaOf(target, { classTransformerOptions, direction })).toThrow(error);
      }
    });

    it('throw without the storage too', () => {
      const error = 'The properties userId and userID of Clash take one place in plain objects, userid:';

      expect(() => targetConstructorToSchema(Clash, { classTransformerOptions })).toThrow(error);
      expect(() => targetConstructorToSchema(Clash, { classTransformerOptions, direction: 'output' })).toThrow(error);
    });

    it('are free when both come from @Expose(), whatever the policy says of them', () => {
      class Aliases {
        @IsString() @Expose({ name: 'userid' }) userId = 'a';
        @IsString() @Expose({ name: 'userid' }) userID = 'b';
      }

      class OwnName {
        @IsString() @Expose({ name: 'text' }) title = 'a';
        @IsString() @Expose({ name: 'text' }) text = 'b';
      }

      expect(schemaOf(Aliases, { classTransformerOptions }).properties).toEqual({
        userid: {
          allOf: [
            { type: 'string', default: 'a' },
            { type: 'string', default: 'b' },
          ],
        },
      });
      expect(instanceToPlain(new Aliases(), classTransformerOptions)).toEqual({ userid: 'b' });
      expect(schemaOf(OwnName, { classTransformerOptions, direction: 'output' }).properties).toEqual({
        text: { type: 'string' },
      });
      expect(instanceToPlain(new OwnName(), classTransformerOptions)).toEqual({ text: 'b' });
    });

    it('are found also when the name of one property is the one that another has without the policy', () => {
      class Shadowed {
        @IsString() @Expose({ name: 'userId' }) owner = 'a';
        @IsString() userId = 'b';
        @IsString() userID = 'c';
      }

      expect(() => schemaOf(Shadowed, { classTransformerOptions })).toThrow(
        'The properties userId and userID of Shadowed take one place in plain objects, userid:',
      );
    });
  });

  it('nest in the objects of @Expose({ path }), which are required when a property under them is', () => {
    class Order {
      @IsString() @Expose({ path: ['customer', 'fullName'] }) customerName: string;
      @IsOptional() @IsString() @Expose({ path: ['customer', 'contact', 'email'] }) customerEmail?: string;
      @IsOptional() @IsString() note?: string;
      @IsOptional() @IsString() @Expose({ path: ['shipping', 'street'] }) street?: string;
      @IsInt() total: number;
    }
    const expected = {
      properties: {
        customer: {
          type: 'object',
          properties: {
            fullName: { type: 'string' },
            contact: { type: 'object', properties: { email: { type: ['string', 'null'] } } },
          },
          required: ['fullName'],
        },
        note: { type: ['string', 'null'] },
        shipping: { type: 'object', properties: { street: { type: ['string', 'null'] } } },
        total: { type: 'integer' },
      },
      required: ['customer', 'total'],
    };

    expect(schemaOf(Order)).toMatchObject(expected);
    // The naming policy leaves the keys of a path as they are.
    const classTransformerOptions = { namingPolicy: snakeCaseNaming };
    expect(schemaOf(Order, { classTransformerOptions, direction: 'output' })).toMatchObject(expected);
  });
});

describe('two properties at one place in plain objects', () => {
  class Search {
    @IsString() @MinLength(2) @Expose({ name: 'q' }) text: string;
    @IsOptional() @IsString() @MaxLength(5) @Expose({ name: 'q' }) prefix?: string;
    @IsString() @Expose({ name: 'lang' }) language: string;
    @IsString() @Expose({ name: 'lang' }) locale: string;
  }

  it('both describe the value of the input, which fills them, and require it when one of them does', () => {
    expect(schemaOf(Search)).toMatchObject({
      properties: {
        q: {
          allOf: [
            { type: 'string', minLength: 2 },
            { type: ['string', 'null'], maxLength: 5 },
          ],
        },
        // Two equal schemas say it once.
        lang: { type: 'string' },
      },
      required: ['q', 'lang'],
    });
    expect(plainToInstance(Search, { q: 'abc', lang: 'it' })).toEqual({
      text: 'abc',
      prefix: 'abc',
      language: 'it',
      locale: 'it',
    });
  });

  it('are the last one in the output, as instanceToPlain writes them', () => {
    const schema = schemaOf(Search, { direction: 'output' });

    expect(schema.properties?.q).toEqual({ type: ['string', 'null'], maxLength: 5 });
    expect(schema.required).toEqual(['lang']);
    const search = Object.assign(new Search(), { text: 'first', prefix: 'last', language: 'it', locale: 'en' });
    expect(instanceToPlain(search)).toEqual({ q: 'last', lang: 'en' });
  });

  it('are the last one in the output when its rules refuse null, which @IsUndefinable() does not let in', () => {
    class Reply {
      @IsInt() @Expose({ name: 'code' }) number = 1;
      @IsUndefinable() @IsString() @Expose({ name: 'code' }) text = 'a';
    }

    const options = { direction: 'output', classTransformerOptions: { exposeNullFields: false } } as const;
    expect(schemaOf(Reply, options).properties?.code).toEqual({ type: 'string' });
  });

  it('are any of them in the output when class-transformer may leave the last one out', () => {
    class Reply {
      @IsString() @Expose({ name: 'note' }) text = 'a';
      @IsNullable() @IsInt() @Expose({ name: 'note' }) count: number | null = null;
      @IsString() @Expose({ name: 'mail' }) address = 'b';
      @IsInt() @Expose({ name: 'mail' }) @Exclude({ if: () => true }) quota = 1;
      @IsString() @Expose({ name: 'size' }) width = 'c';
      @IsInt() @Expose({ name: 'size' }) height: number | null = null;
    }
    const classTransformerOptions = { exposeNullFields: false };
    const either = { anyOf: [{ type: 'string' }, { type: 'integer' }] };
    const last = { type: 'integer' };

    expect(schemaOf(Reply, { direction: 'output' }).properties).toEqual({
      note: { type: ['integer', 'null'] },
      mail: either,
      size: last,
    });
    expect(instanceToPlain(new Reply())).toEqual({ note: null, mail: 'b', size: null });
    // With skipMissingProperties a null passes the rules of height, so that it may be left out too.
    const options = { classTransformerOptions, direction: 'output' } as const;
    expect(schemaOf(Reply, options).properties).toEqual({ note: either, mail: either, size: last });
    expect(schemaOf(Reply, { ...options, skipMissingProperties: true }).properties?.size).toEqual(either);
    expect(instanceToPlain(new Reply(), classTransformerOptions)).toEqual({ note: 'a', mail: 'b', size: 'c' });
  });

  it('share a path in the input, where one of them may also hold the object of the other', () => {
    class Twice {
      @IsString() @Expose({ path: ['a', 'b'] }) first: string;
      @IsOptional() @IsString() @MaxLength(3) @Expose({ path: ['a', 'b'] }) second?: string;
    }
    class Holder {
      @ValidateNested() address: object;
      @IsString() @Expose({ path: ['address', 'city'] }) city: string;
    }

    expect(schemaOf(Twice)).toMatchObject({
      properties: {
        a: {
          type: 'object',
          properties: { b: { allOf: [{ type: 'string' }, { type: ['string', 'null'], maxLength: 3 }] } },
          required: ['b'],
        },
      },
      required: ['a'],
    });
    expect(schemaOf(Holder)).toMatchObject({
      properties: {
        address: {
          allOf: [{ type: 'object' }, { type: 'object', properties: { city: { type: 'string' } }, required: ['city'] }],
        },
      },
      required: ['address'],
    });
    expect(plainToInstance(Holder, { address: { city: 'Rome' } })).toEqual({ address: { city: 'Rome' }, city: 'Rome' });
  });

  it('throw the error of instanceToPlain in the output when their paths meet', () => {
    class Order {
      @IsString() customer = 'Ada';
      @IsString() @Expose({ path: ['customer', 'fullName'] }) customerName = 'Ada';
    }
    class Twice {
      @IsString() @Expose({ path: ['a', 'b'] }) first = '1';
      @IsString() @Expose({ path: ['a', 'b'] }) second = '2';
    }
    class Deeper {
      @IsString() @Expose({ path: ['a', 'b'] }) first = '1';
      @IsString() @Expose({ path: ['a', 'b', 'c'] }) second = '2';
    }
    class Above {
      @IsString() @Expose({ path: ['a', 'b', 'c'] }) first = '1';
      @IsString() @Expose({ path: ['a', 'b'] }) second = '2';
    }

    class PathFirst {
      @IsString() @Expose({ path: ['customer', 'fullName'] }) customerName = 'Ada';
      @IsString() customer = 'Ada';
    }

    for (const target of [Order, Twice, Deeper, Above]) {
      let written: unknown;
      try {
        instanceToPlain(new target());
      } catch (error) {
        written = error;
      }
      expect(written).toBeInstanceOf(TypeError);
      expect(() => schemaOf(target, { direction: 'output' })).toThrow(written as TypeError);
      expect(() => schemaOf(target)).not.toThrow();
    }
    // The same place, whichever of the two properties comes first.
    const place = 'of PathFirst take one place in plain objects, customer: give one of them another name';
    expect(() => instanceToPlain(new PathFirst())).toThrow(place);
    expect(() => schemaOf(PathFirst, { direction: 'output' })).toThrow(place);
  });
});

describe('the schemas with exposeNullFields: false', () => {
  class Profile {
    @IsOptional() @IsString() nickname: string | null = null;
    @IsNullable() @IsString() bio: string | null = null;
    @IsUndefinable() @IsString() motto?: string;
    @IsString() name = 'Ada';
    @Equals(null) nothing = null;
    @IsIn([null, 'a']) choice = null;
    @AnyOf([Equals(null), IsInt()]) union = null;
    @IsNullable({ each: true }) @IsInt({ each: true }) items = [1, null];
  }
  const classTransformerOptions = { exposeNullFields: false };

  it('do not let a property of the output be null, nor require one that may be: it goes out as missing', () => {
    const schema = schemaOf(Profile, { classTransformerOptions, direction: 'output' });

    expect(schema.properties).toMatchObject({ nickname: { type: 'string' }, bio: { type: 'string' } });
    expect(schema.required).toEqual(['name', 'items']);
    // The nulls in a list stay.
    expect(schema.properties?.items).toEqual({ type: 'array', items: { type: ['integer', 'null'] } });
    expect(instanceToPlain(new Profile(), classTransformerOptions)).toEqual({ name: 'Ada', items: [1, null] });
    expect(schemaOf(Profile, { direction: 'output' }).required).toEqual([
      'bio',
      'name',
      'nothing',
      'choice',
      'union',
      'items',
    ]);
  });

  it('require a property of the output whose rules refuse null, also for groups that ask for no nested object', () => {
    class Node {
      // Without groups of its own, @ValidateNested() refuses a null for every group, and asks for a value for none.
      @ValidateNested() @IsNotIn([undefined], { groups: ['a'] }) child: unknown = null;
      @IsNotIn([undefined], { groups: ['a'] }) other: unknown = null;
    }
    const options = { classTransformerOptions, direction: 'output', groups: ['a'] } as const;

    expect(schemaOf(Node, { ...options, groups: ['a'] }).required).toEqual(['child']);
    expect(validateSync(new Node(), { groups: ['a'] }).map(error => error.property)).toEqual(['child']);
  });

  it('take a null of the input for a missing value: only a property that may be missing takes it', () => {
    const schema = schemaOf(Profile, { classTransformerOptions });

    expect(schema.properties).toMatchObject({
      nickname: { type: ['string', 'null'] },
      // @IsNullable() lets a value be null, and refuses a missing one.
      bio: { type: 'string' },
      motto: { type: ['string', 'null'] },
      // The class has a value for it.
      name: { type: ['string', 'null'], default: 'Ada' },
    });
    expect(schema.required).toEqual(['bio', 'nothing', 'choice', 'union', 'items']);
    expect(schemaOf(Profile).properties).toMatchObject({
      bio: { type: ['string', 'null'] },
      motto: { type: 'string' },
    });
  });

  it('are the same with the option at its default, true or undefined', () => {
    const expected = schemaOf(Profile, { direction: 'output' });
    for (const exposeNullFields of [true, undefined]) {
      const options: ClassTransformerOptions = exposeNullFields === undefined ? {} : { exposeNullFields };
      expect(schemaOf(Profile, { classTransformerOptions: options, direction: 'output' })).toEqual(expected);
    }
  });

  it('follow the option without the storage of class-transformer too', () => {
    class Note {
      @IsNullable() @IsString() text: string | null;
      @IsDefined() @ValidateIf(() => true) other: unknown;
    }
    const options = { classTransformerOptions, direction: 'output' } as const;

    expect(targetConstructorToSchema(Note, options)).toMatchObject({ properties: { text: { type: 'string' } } });
    expect(targetConstructorToSchema(Note, options).required).toBeUndefined();
  });
});
