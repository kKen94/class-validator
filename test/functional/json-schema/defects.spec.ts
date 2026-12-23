import {
  Allow,
  Contains,
  IsBooleanString,
  IsDateString,
  IsEnum,
  IsIn,
  IsInstance,
  IsInt,
  IsIP,
  IsNotEmpty,
  IsNotEmptyObject,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinDate,
  NotContains,
  NotEquals,
  Validate,
  ValidateNested,
  ValidatePromise,
  ValidatorConstraint,
  getMetadataStorage,
  isBooleanString,
  isDateString,
  registerDecorator,
  validateSync,
} from '../../../src';
import type { ValidatorConstraintInterface } from '../../../src';
import { JSONSchema, targetConstructorToSchema, validationMetadatasToSchemas } from '../../../src/json-schema';
import { FakeTransformerStorage } from './fake-class-transformer';

// The defects of class-validator-jsonschema 5.2.0 that the fold-in fixes, each with the reproduction that showed it.

describe('defects of class-validator-jsonschema 5.2.0', () => {
  it('IsIP(6) as a number gives ipv6, and IsIP() without a version either format', () => {
    class Address {
      @IsIP(6) v6: string;
      @IsIP() any: string;
    }
    expect(targetConstructorToSchema(Address).properties).toEqual({
      v6: { type: 'string', format: 'ipv6' },
      any: { type: 'string', anyOf: [{ format: 'ipv4' }, { format: 'ipv6' }] },
    });
  });

  it('Matches keeps a string pattern, and leaves out a pattern whose flags the schema cannot carry', () => {
    class Code {
      @Matches('^a+$') plain: string;
      @Matches(/^abc$/i) insensitive: string;
      @Matches('^abc$', 'i') insensitiveString: string;
      @Matches(/^a.c$/s) dotAll: string;
    }
    expect(targetConstructorToSchema(Code).properties).toEqual({
      plain: { type: 'string', pattern: '^a+$' },
      insensitive: { type: 'string' },
      insensitiveString: { type: 'string' },
      dotAll: { type: 'string' },
    });
  });

  it('Matches leaves out a pattern that is not valid in Unicode mode', () => {
    class Code {
      // An escaped dash is an identity escape, which the Unicode mode rejects.
      @Matches(new RegExp('^\\-$')) escapedDash: string;
    }
    expect(targetConstructorToSchema(Code).properties?.escapedDash).toEqual({ type: 'string' });
  });

  it('MinDate with a function gives the date-time format without a bound', () => {
    class Event {
      @MinDate(() => new Date()) when: Date;
    }
    expect(targetConstructorToSchema(Event).properties?.when).toEqual({ type: 'string', format: 'date-time' });
  });

  it('IsIn with null among the values lists null with its type', () => {
    class Toggle {
      @IsIn([true, false, null]) value: boolean | null;
      @IsIn(['a', 1, 1.5]) mixed: string | number;
    }
    expect(targetConstructorToSchema(Toggle).properties).toEqual({
      value: { type: ['boolean', 'null'], enum: [true, false, null] },
      mixed: { type: ['string', 'number'], enum: ['a', 1, 1.5] },
    });
  });

  it('@Min with @IsInt keeps the type integer, in either order', () => {
    class Counter {
      @IsInt() @Min(1) a: number;
      @Min(1) @IsInt() b: number;
    }
    expect(targetConstructorToSchema(Counter).properties).toEqual({
      a: { type: 'integer', minimum: 1 },
      b: { type: 'integer', minimum: 1 },
    });
  });

  it('Contains escapes the seed in the pattern', () => {
    class Expression {
      @Contains('a+b') expr: string;
      @Contains('x-y(z)') dashed: string;
    }
    const { properties } = targetConstructorToSchema(Expression);
    expect(properties).toEqual({
      expr: { type: 'string', pattern: 'a\\+b' },
      dashed: { type: 'string', pattern: 'x-y\\(z\\)' },
    });
    expect(new RegExp((properties?.dashed as { pattern: string }).pattern, 'u').test('ax-y(z)b')).toBe(true);
  });

  it('two not keywords on one property both apply: NOT x AND NOT y', () => {
    class Word {
      @NotEquals('x') @NotContains('y') v: string;
    }
    expect(targetConstructorToSchema(Word).properties?.v).toEqual({
      not: { const: 'x' },
      type: 'string',
      allOf: [{ not: { pattern: 'y' } }],
    });
  });

  it('IsEnum on a numeric enum lists its values, typed by them', () => {
    enum Level {
      A,
      B,
    }
    class Leveled {
      @IsEnum(Level) n: Level;
    }
    expect(targetConstructorToSchema(Leveled).properties?.n).toEqual({ type: 'integer', enum: [0, 1] });
  });

  it('a declared type is never constructed, so one that needs arguments does not break the generation', () => {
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
    expect(() => targetConstructorToSchema(Parent, { classTransformerMetadataStorage: storage })).not.toThrow();
    expect(constructed).toBe(0);
  });

  it('ValidateNested with each and no @Type gives an array, not a reference to Array', () => {
    class Item {
      @IsString() id: string;
    }
    class List {
      @ValidateNested({ each: true }) items: Item[];
    }
    expect(targetConstructorToSchema(List).properties?.items).toEqual({ type: 'array', items: { type: 'object' } });
  });

  it('a custom validator on an array property gives no reference to Array', () => {
    @ValidatorConstraint({ name: 'customArr' })
    class CustomArr implements ValidatorConstraintInterface {
      validate(): boolean {
        return true;
      }
    }
    class Tagged {
      @Validate(CustomArr) tags: string[];
    }
    // Without design:type metadata the type of the property is unknown.
    expect(targetConstructorToSchema(Tagged).properties?.tags).toEqual({});
  });

  it('a required list in @JSONSchema joins the computed one instead of merging by index', () => {
    @JSONSchema({ required: ['b'] })
    class Pair {
      @IsString() a: string;
      @IsString() b: string;
    }
    expect(targetConstructorToSchema(Pair).required).toEqual(['a', 'b']);
  });

  it('a subclass without rules of its own gets a schema of its own, with its own @JSONSchema', () => {
    @JSONSchema({ title: 'Base' })
    class Base {
      @IsString() a: string;
    }
    @JSONSchema({ title: 'Derived' })
    class Derived extends Base {}
    expect(targetConstructorToSchema(Derived)).toEqual({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      title: 'Derived',
      properties: { a: { type: 'string' } },
      required: ['a'],
    });
    expect(validationMetadatasToSchemas({ classes: [Derived] }).Derived?.title).toBe('Derived');
  });

  it('two classes with the same name fail instead of merging into one schema', () => {
    const makeA = () => {
      class Dup {
        @IsString() first: string;
      }
      return Dup;
    };
    const makeB = () => {
      class Dup {
        @IsInt() second: number;
      }
      return Dup;
    };
    expect(() => validationMetadatasToSchemas({ classes: [makeA(), makeB()] })).toThrow(
      new TypeError(
        'Two classes are named Dup, and the name of a schema must be unique: rename one of them, or give it a static ' +
          'property with another name and pass that property as the schemaNameField option.',
      ),
    );
  });

  it('the generation never renames the rules of the storage for @Expose, so validation still checks them', () => {
    class Keyed {
      @IsString() domainId: string;
    }
    const keyed = Object.assign(new Keyed(), { domainId: 'x' });
    expect(validateSync(keyed)).toHaveLength(0);

    const storage = new FakeTransformerStorage().expose(Keyed, 'domainId', { name: 'domain_id' });
    expect(
      Object.keys(targetConstructorToSchema(Keyed, { classTransformerMetadataStorage: storage }).properties ?? {}),
    ).toEqual(['domain_id']);

    expect(validateSync(keyed)).toHaveLength(0);
    expect(
      getMetadataStorage()
        .getTargetValidationMetadatas(Keyed, false, false)
        .map(metadata => metadata.propertyName),
    ).toEqual(['domainId']);
  });

  it('IsOptional lets the schema accept null, as the validator does', () => {
    class Named {
      @IsOptional() @IsString() name?: string | null;
    }
    expect(validateSync(Object.assign(new Named(), { name: null }))).toHaveLength(0);
    expect(targetConstructorToSchema(Named).properties?.name).toEqual({ type: ['string', 'null'] });
  });

  it('IsDateString accepts the dates and the date-times that the validator accepts', () => {
    class Dated {
      @IsDateString() when: string;
    }
    expect(isDateString('2020-01-01')).toBe(true);
    expect(isDateString('2020-01-01T00:00:00Z')).toBe(true);
    expect(targetConstructorToSchema(Dated).properties?.when).toEqual({
      type: 'string',
      anyOf: [{ format: 'date' }, { format: 'date-time' }],
    });
  });

  it('@Exclude({ toPlainOnly: true }) keeps the property in the schema of a request body', () => {
    class Credentials {
      @IsString() visible: string;
      @IsString() password: string;
    }
    const storage = new FakeTransformerStorage().exclude(Credentials, 'password', { toPlainOnly: true });
    expect(
      Object.keys(
        targetConstructorToSchema(Credentials, { classTransformerMetadataStorage: storage }).properties ?? {},
      ),
    ).toEqual(['visible', 'password']);
  });

  it('@Allow() alone does not make a property required, since the validator accepts a missing value', () => {
    class Anything {
      @Allow() any: unknown;
    }
    expect(validateSync(new Anything())).toHaveLength(0);
    expect(targetConstructorToSchema(Anything)).toEqual({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: { any: {} },
    });
  });

  it('@ValidatePromise() gives no reference to Promise', () => {
    class Deferred {
      @ValidatePromise() @ValidateNested() later: Promise<object>;
    }
    expect(targetConstructorToSchema(Deferred).properties?.later).toEqual({ type: 'object' });
  });

  it('IsNotEmpty no longer forces the type string, also on numbers', () => {
    class Counted {
      @IsNotEmpty() @IsInt() count: number;
    }
    expect(validateSync(Object.assign(new Counted(), { count: 3 }))).toHaveLength(0);
    expect(targetConstructorToSchema(Counted).properties?.count).toEqual({
      type: 'integer',
      minLength: 1,
      not: { type: 'null' },
    });
  });

  it('IsBooleanString accepts 1 and 0 as the validator does', () => {
    class Flagged {
      @IsBooleanString() flag: string;
    }
    expect(isBooleanString('1')).toBe(true);
    expect(targetConstructorToSchema(Flagged).properties?.flag).toEqual({
      type: 'string',
      enum: ['true', 'false', '1', '0'],
    });
  });

  describe('schemaNameField', () => {
    class Author {
      static schemaName = 'AuthorDto';
      @IsString() name: string;
    }
    class Book {
      static schemaName = 'BookDto';
      @IsInstance(Author) author: Author;
    }

    it('applies to targetConstructorToSchema, which describes the class it gets', () => {
      expect(targetConstructorToSchema(Book, { schemaNameField: 'schemaName' })).toEqual({
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        type: 'object',
        properties: { author: { $ref: '#/$defs/AuthorDto' } },
        required: ['author'],
        $defs: {
          AuthorDto: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
        },
      });
    });

    it('names the references as it names the schemas', () => {
      const schemas = validationMetadatasToSchemas({ classes: [Book], schemaNameField: 'schemaName' });
      expect(Object.keys(schemas)).toEqual(['BookDto', 'AuthorDto']);
      expect(schemas.BookDto?.properties?.author).toEqual({ $ref: '#/$defs/AuthorDto' });
    });
  });
});

describe('issues of class-validator-jsonschema 5.2.0', () => {
  it('describes the validation groups as validate() applies them (#61)', () => {
    class Grouped {
      @IsString({ groups: ['create'] }) name: string;
      @IsInt({ groups: ['update'] }) version: number;
      @IsString() note: string;
    }
    const keys = (options: Parameters<typeof targetConstructorToSchema>[1]): string[] =>
      Object.keys(targetConstructorToSchema(Grouped, options).properties ?? {});

    expect(keys({})).toEqual(['name', 'version', 'note']);
    expect(keys({ groups: ['create'] })).toEqual(['name']);
    expect(keys({ groups: ['create'], always: true })).toEqual(['name', 'note']);
    expect(keys({ strictGroups: true })).toEqual(['note']);
  });

  it('writes nested classes into the schema that uses them with the inline option, and references a cycle (#105)', () => {
    class Leaf {
      @IsInt() weight: number;
    }
    class Node {
      @IsString() label: string;
      // A standard decorator cannot name its own class, which is not defined yet: @Type gives it later.
      @IsOptional() @ValidateNested() parent: Node;
      @IsOptional() @IsInstance(Leaf) leaf: Leaf;
    }
    const storage = new FakeTransformerStorage().type(Node, 'parent', () => Node);

    expect(targetConstructorToSchema(Node, { inline: true, classTransformerMetadataStorage: storage })).toEqual({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: {
        label: { type: 'string' },
        parent: { anyOf: [{ $ref: '#/$defs/Node' }, { type: 'null' }] },
        leaf: { type: ['object', 'null'], properties: { weight: { type: 'integer' } }, required: ['weight'] },
      },
      required: ['label'],
      $defs: {
        Node: {
          type: 'object',
          properties: {
            label: { type: 'string' },
            parent: { anyOf: [{ $ref: '#/$defs/Node' }, { type: 'null' }] },
            leaf: { type: ['object', 'null'], properties: { weight: { type: 'integer' } }, required: ['weight'] },
          },
          required: ['label'],
        },
      },
    });
  });

  it('names the class, the property and the converter when a converter fails (#121)', () => {
    class Broken {
      @IsString() name: string;
    }
    const cause = new Error('boom');
    let error: unknown;
    try {
      targetConstructorToSchema(Broken, {
        additionalConverters: {
          isString: () => {
            throw cause;
          },
        },
      });
    } catch (thrown) {
      error = thrown;
    }
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe('The isString converter failed on Broken.name.');
    expect((error as Error).cause).toBe(cause);
  });

  it('names the class and the property when a @JSONSchema function fails', () => {
    const cause = new Error('boom');
    class Broken {
      @JSONSchema(() => {
        throw cause;
      })
      @IsString()
      name: string;
    }
    expect(() => targetConstructorToSchema(Broken)).toThrow(
      expect.objectContaining({ message: 'The @JSONSchema() function of Broken.name failed.', cause }),
    );
  });

  it('keeps the keywords next to a reference, which JSON Schema 2020-12 applies together (#39)', () => {
    class Settings {
      @IsString() theme: string;
    }
    class Profile {
      @JSONSchema({ description: 'The settings of the profile' })
      @IsNotEmptyObject()
      @IsInstance(Settings)
      settings: Settings;
    }
    expect(targetConstructorToSchema(Profile).properties?.settings).toEqual({
      $ref: '#/$defs/Settings',
      type: 'object',
      minProperties: 1,
      description: 'The settings of the profile',
    });
  });

  it('describes built-in classes by their JSON shape instead of referencing them (#23)', () => {
    class Built {
      @IsInstance(Date) date: Date;
      @IsInstance(Array) array: unknown[];
      @IsInstance(Map) map: Map<string, unknown>;
      @IsInstance(Set) set: Set<unknown>;
      @IsInstance(Object) object: object;
      @IsInstance(Promise) promise: Promise<unknown>;
      @IsInstance(String) string: string;
      @IsInstance(Number) number: number;
      @IsInstance(Boolean) boolean: boolean;
    }
    expect(targetConstructorToSchema(Built).properties).toEqual({
      date: { type: 'string', format: 'date-time' },
      array: { type: 'array' },
      map: { type: 'object' },
      set: { type: 'array', uniqueItems: true },
      object: { type: 'object' },
      promise: {},
      string: { type: 'string' },
      number: { type: 'number' },
      boolean: { type: 'boolean' },
    });
  });

  it('escapes the name of a schema in its reference', () => {
    class Child {
      static schemaName = 'Child/Ünïcode ~1';
      @IsString() name: string;
    }
    class Parent {
      @IsInstance(Child) child: Child;
    }
    const schema = targetConstructorToSchema(Parent, { schemaNameField: 'schemaName' });
    expect(schema.properties?.child).toEqual({ $ref: '#/$defs/Child~1%C3%9Cn%C3%AFcode%20~01' });
    expect(Object.keys(schema.$defs ?? {})).toEqual(['Child/Ünïcode ~1']);

    const outside = targetConstructorToSchema(Parent, {
      schemaNameField: 'schemaName',
      refPointerPrefix: 'https://example.com/schemas/',
    });
    expect(outside.properties?.child).toEqual({ $ref: 'https://example.com/schemas/Child%2F%C3%9Cn%C3%AFcode%20~1' });
  });

  it('refuses an anonymous class that a schema references, which it cannot name', () => {
    const Anonymous = (() => class {})();
    class Holder {
      @IsInstance(Anonymous) value: unknown;
    }
    expect(() => targetConstructorToSchema(Holder)).toThrow(
      expect.objectContaining({
        message: 'The isInstance converter failed on Holder.value.',
        cause: new TypeError(
          'A class without a name cannot have a schema of its own: give it a name, or a static name property.',
        ),
      }),
    );
  });

  it('reads the rules on the global object at each call', () => {
    class Stored {
      name: string;
    }
    const key = Symbol.for('@kken94/class-validator.metadata-storage.v2');
    const original: unknown = Reflect.get(globalThis, key);
    try {
      // Other rules replace those on the global object between two calls, as in a test that starts from none.
      Reflect.set(globalThis, key, undefined);
      registerDecorator({
        name: 'isString',
        target: Stored,
        propertyName: 'name',
        validator: { validate: (value: unknown) => typeof value === 'string' },
      });
      expect(targetConstructorToSchema(Stored).properties).toEqual({ name: { type: 'string' } });
    } finally {
      Reflect.set(globalThis, key, original);
    }
    expect(targetConstructorToSchema(Stored).properties).toEqual({});
  });
});
