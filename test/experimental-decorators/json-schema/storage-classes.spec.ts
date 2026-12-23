import { IsInt, IsString, registerDecorator } from '../../../src';
import { validationMetadatasToSchemas } from '../../../src/json-schema';

// experimentalDecorators add the rules to the metadata storage when a class is defined, so the storage knows every
// decorated class. Standard decorators leave them on the class until it is first looked up.

// A class expression, as a mixin returns, has no name; registerDecorator gives it a rule.
const Identified = (() =>
  class {
    id: string;
  })();
registerDecorator({
  name: 'hasId',
  target: Identified,
  propertyName: 'id',
  validator: { validate: (value: unknown) => typeof value === 'string' },
});

class Entity extends Identified {
  @IsString() name: string;
}

class Tag {
  @IsInt() weight: number;
}

describe('the classes of the metadata storage', () => {
  it('are described when no classes are given, but for anonymous ones', () => {
    expect(Identified.name).toBe('');
    expect(validationMetadatasToSchemas()).toEqual({
      [Entity.name]: {
        type: 'object',
        properties: { id: {}, name: { type: 'string' } },
        required: ['id', 'name'],
      },
      [Tag.name]: { type: 'object', properties: { weight: { type: 'integer' } }, required: ['weight'] },
    });
  });

  it('are none in an empty storage', () => {
    // Without rules on the global object, the library starts with none, as before any decorated class is loaded.
    const key = Symbol.for('@kken94/class-validator.metadata-storage.v2');
    const original: unknown = Reflect.get(globalThis, key);
    try {
      Reflect.set(globalThis, key, undefined);
      expect(validationMetadatasToSchemas()).toEqual({});
    } finally {
      Reflect.set(globalThis, key, original);
    }
  });
});
