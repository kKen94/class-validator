import { IsString } from '../../../src';
import { JSONSchema, targetConstructorToSchema } from '../../../src/json-schema';

const SCHEMAS = Symbol.for('@kken94/class-validator.json-schema.v2');

describe('@JSONSchema with experimentalDecorators', () => {
  it('keeps its schemas on the global object, under a key of its own', () => {
    @JSONSchema({ title: 'Kept' })
    class Kept {
      @JSONSchema({ description: 'The name' })
      @IsString()
      name: string;
    }

    const store = (globalThis as Record<symbol, unknown>)[SCHEMAS];
    expect(store).toBeInstanceOf(WeakMap);
    expect((store as WeakMap<object, unknown>).get(Kept)).toEqual([
      { propertyName: 'name', schema: { description: 'The name' } },
      { propertyName: undefined, schema: { title: 'Kept' } },
    ]);
  });

  it('shares its schemas with every other copy of this major version, such as its other build', async () => {
    @JSONSchema({ title: 'Shared' })
    class Shared {
      @IsString() name: string;
    }

    let schema: unknown;
    await jest.isolateModulesAsync(async () => {
      schema = (await import('../../../src/json-schema')).targetConstructorToSchema(Shared);
    });
    expect(schema).toEqual(targetConstructorToSchema(Shared));
    expect(schema).toHaveProperty('title', 'Shared');
  });

  it('refuses a value of another shape under its key, and leaves it in place', () => {
    const original: unknown = Reflect.get(globalThis, SCHEMAS);
    const other = new Map();
    Reflect.set(globalThis, SCHEMAS, other);
    try {
      expect(() => {
        class Refused {
          @JSONSchema({ title: 'Refused' })
          name: string;
        }
        return Refused;
      }).toThrow(
        new TypeError(
          'The global object holds a value under Symbol(@kken94/class-validator.json-schema.v2) that this copy of ' +
            'class-validator cannot read: load copies of one major version only.',
        ),
      );
      expect(Reflect.get(globalThis, SCHEMAS)).toBe(other);
    } finally {
      Reflect.set(globalThis, SCHEMAS, original);
    }
  });
});
