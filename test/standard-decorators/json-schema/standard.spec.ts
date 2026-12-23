import { IsString, ValidateNested, validateSync } from '../../../src';
import { JSONSchema, targetConstructorToSchema, validationMetadatasToSchemas } from '../../../src/json-schema';

const SCHEMAS = Symbol.for('@kken94/class-validator.json-schema.v2');

describe('JSON Schema with standard decorators', () => {
  it('keeps the schemas of @JSONSchema in the decorator metadata of each class', () => {
    @JSONSchema({ title: 'Base' })
    class Base {
      @JSONSchema({ description: 'The name' })
      @IsString()
      name: string;
    }

    @JSONSchema({ title: 'Child' })
    class Child extends Base {}

    const metadataKey = (Symbol as unknown as { metadata: symbol }).metadata;
    const metadataOf = (cls: object): Record<symbol, unknown> => Reflect.get(cls, metadataKey);
    expect(Object.hasOwn(metadataOf(Base), SCHEMAS)).toBe(true);
    expect(Object.hasOwn(metadataOf(Child), SCHEMAS)).toBe(true);
    expect(metadataOf(Base)[SCHEMAS]).toEqual([
      { propertyName: 'name', schema: { description: 'The name' } },
      { propertyName: undefined, schema: { title: 'Base' } },
    ]);
    expect(metadataOf(Child)[SCHEMAS]).toEqual([{ propertyName: undefined, schema: { title: 'Child' } }]);

    expect(targetConstructorToSchema(Child)).toEqual({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      title: 'Child',
      properties: { name: { type: 'string', description: 'The name' } },
      required: ['name'],
    });
  });

  it('describes a nested value without @Type as any object, since no declared type is recorded', () => {
    class User {
      @IsString() name: string;
    }
    class Post {
      @ValidateNested() user: User;
    }
    expect(targetConstructorToSchema(Post)).toMatchObject({
      properties: { user: { type: 'object' } },
      required: ['user'],
    });
  });

  it('describes without the classes option only the classes looked up so far', () => {
    class Seen {
      @IsString() name: string;
    }
    class Unseen {
      @IsString() name: string;
    }

    expect(validationMetadatasToSchemas()).not.toHaveProperty('Seen');
    expect(validateSync(Object.assign(new Seen(), { name: 'x' }))).toEqual([]);
    const schemas = validationMetadatasToSchemas();
    expect(schemas).toHaveProperty('Seen');
    expect(schemas).not.toHaveProperty('Unseen');
    expect(validationMetadatasToSchemas({ classes: [Unseen] })).toHaveProperty('Unseen');
  });

  it('refuses #private members, which the validation never reads', () => {
    expect(() => {
      class Hidden {
        @JSONSchema({ title: 'Secret' })
        #secret = '';

        reveal(): string {
          return this.#secret;
        }
      }
      return Hidden;
    }).toThrow(
      new TypeError(
        '@JSONSchema() cannot decorate the private member #secret: only public instance properties are validated.',
      ),
    );
  });

  it('needs decorator metadata', () => {
    const context = { kind: 'field', name: 'name', static: false, private: false, metadata: undefined };
    expect(() => JSONSchema({})(undefined, context as unknown as ClassFieldDecoratorContext)).toThrow(
      new TypeError(
        '@JSONSchema() needs decorator metadata, which the class did not get: compile it with TypeScript 5.2 or later, ' +
          'or with experimentalDecorators, and load @kken94/class-validator before it is defined.',
      ),
    );
  });
});
