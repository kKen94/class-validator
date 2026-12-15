import * as api from '../../src/index';
import * as decorators from '../../src/decorator/decorators';
import * as jsonSchema from '../../src/json-schema';
import * as phone from '../../src/phone';

describe('package exports', () => {
  it('exports the validation API next to the decorators, and no internals', () => {
    expect(
      Object.keys(api)
        .filter(name => !(name in decorators))
        .sort()
    ).toEqual([
      'ValidationError',
      'ValidationFailedError',
      'ValidationTypes',
      'getMetadataStorage',
      'registerDecorator',
      'useContainer',
      'validate',
      'validateOrReject',
      'validateSync',
    ]);
  });

  it('exports every decorator, with its check function and its constant', () => {
    expect(Object.keys(decorators).filter(name => !(name in api))).toEqual([]);
  });

  it('exports the phone number check from an entry of its own', () => {
    expect(Object.keys(phone).sort()).toEqual(['IS_PHONE_NUMBER', 'IsPhoneNumber', 'isPhoneNumber']);
    expect(Object.keys(phone).filter(name => name in api)).toEqual([]);
  });

  it('exports the JSON Schema generation from an entry of its own', () => {
    expect(Object.keys(jsonSchema).sort()).toEqual([
      'JSONSchema',
      'defaultConverters',
      'targetConstructorToSchema',
      'validationMetadatasToSchemas',
    ]);
    expect(Object.keys(jsonSchema).filter(name => name in api)).toEqual([]);
  });

  it('loads the root and the JSON Schema entries without libphonenumber-js, an optional peer dependency', async () => {
    const entries = ['libphonenumber-js', 'libphonenumber-js/max', 'libphonenumber-js/min', 'libphonenumber-js/mobile'];
    try {
      await jest.isolateModulesAsync(async () => {
        for (const entry of entries) {
          jest.doMock(entry, () => {
            throw new Error(`The root entry loaded ${entry}.`);
          });
        }
        await expect(import('../../src/index')).resolves.toHaveProperty('validate');
        await expect(import('../../src/json-schema')).resolves.toHaveProperty('validationMetadatasToSchemas');
      });
    } finally {
      for (const entry of entries) jest.dontMock(entry);
    }
  });

  it('keeps the metadata storage on the global object, under a key of its own', () => {
    const storage = api.getMetadataStorage();
    expect((globalThis as Record<symbol, unknown>)[Symbol.for('@kken94/class-validator.metadata-storage.v1')]).toBe(
      storage
    );
  });

  it('shares the metadata storage with every other copy of this major version, such as its other build', async () => {
    let otherStorage: unknown;
    await jest.isolateModulesAsync(async () => {
      otherStorage = (await import('../../src/index')).getMetadataStorage();
    });
    expect(otherStorage).toBe(api.getMetadataStorage());
  });
});
