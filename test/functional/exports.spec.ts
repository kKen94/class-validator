import * as api from '../../src/index';
import * as decorators from '../../src/decorators/index';
import * as jsonSchema from '../../src/json-schema';
import * as mappedTypes from '../../src/mapped-types';
import * as phone from '../../src/phone';

describe('package exports', () => {
  it('exports the validation API next to the decorators, and no internals', () => {
    expect(
      Object.keys(api)
        .filter(name => !(name in decorators))
        .sort(),
    ).toEqual([
      'VALIDATE_OBJECT',
      'ValidationDepthExceededError',
      'ValidationError',
      'ValidationFailedError',
      'ValidationTypes',
      'getMetadataStorage',
      'nestedClassesOf',
      'registerDecorator',
      'toStandardSchema',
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

  it('exports the mapped types from an entry of their own', () => {
    expect(Object.keys(mappedTypes).sort()).toEqual(['IntersectionType', 'OmitType', 'PartialType', 'PickType']);
    expect(Object.keys(mappedTypes).filter(name => name in api)).toEqual([]);
  });

  it('loads every entry but the phone one without libphonenumber-js, an optional peer dependency', async () => {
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
        await expect(import('../../src/mapped-types')).resolves.toHaveProperty('PartialType');
      });
    } finally {
      for (const entry of entries) jest.dontMock(entry);
    }
  });
});
