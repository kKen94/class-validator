import { IsInt, IsString, getMetadataStorage, validateSync } from '../../src';
import { OmitType, PickType } from '../../src/mapped-types';

describe('the classes of mapped types, with standard decorators', () => {
  it('copy an accessor field as a data property, with its rules', () => {
    class Settings {
      @IsInt() accessor volume: unknown;
      @IsString() label: unknown = 'main';
    }
    const Picked = PickType(Settings, ['volume']);
    const picked = Object.assign(new Picked(), { volume: 'loud' });

    expect(Object.getOwnPropertyDescriptor(picked, 'volume')?.value).toBe('loud');
    expect(validateSync(picked).map(error => error.constraints)).toEqual([
      { isInt: 'volume must be an integer number' },
    ]);
  });

  it('give a subclass decorator metadata that inherits theirs, whose rules are read once', () => {
    class User {
      @IsString() name: unknown;
    }
    const Omitted = OmitType(User, []);
    class Admin extends Omitted {
      @IsString() role: unknown;
    }
    const metadataKey = (Symbol as { metadata?: symbol }).metadata ?? Symbol.for('Symbol.metadata');
    const metadata: unknown = Reflect.get(Admin, metadataKey);

    expect(Object.getPrototypeOf(metadata)).toBe(Reflect.get(Omitted, metadataKey));
    // As TypeScript defines the metadata of a class, so that another library can replace it.
    const attributesOf = (cls: object): unknown[] => {
      const { writable, enumerable, configurable } = Object.getOwnPropertyDescriptor(cls, metadataKey) ?? {};
      return [writable, enumerable, configurable];
    };
    expect(attributesOf(Omitted)).toEqual(attributesOf(User));
    expect(
      getMetadataStorage()
        .getTargetValidationMetadatas(Admin, false, false)
        .map(rule => rule.propertyName)
        .sort(),
    ).toEqual(['name', 'role']);
  });
});
