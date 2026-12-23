import {
  IsString,
  getMetadataStorage,
  validate,
  validateSync,
  type ValidationMetadata,
  ValidationTypes,
} from '../../src';
import { targetConstructorToSchema } from '../../src/json-schema';
import { PartialType } from '../../src/mapped-types';

// The rules of class-validator 1.x, as it leaves them: with experimentalDecorators on the global object, and with
// standard decorators in the decorator metadata of the class.
const RULES = Symbol.for('@kken94/class-validator.metadata-storage.v1');
const ENTRIES = Symbol.for('@kken94/class-validator.decorator-entries.v1');
const METADATA = Reflect.get(Symbol, 'metadata') as symbol;

type AnyClass = abstract new (...args: never[]) => object;

/** Gives a class a rule as class-validator 1.x does with experimentalDecorators. */
function decorateOnGlobalObject(target: AnyClass): void {
  const rule: ValidationMetadata = {
    type: ValidationTypes.CUSTOM_VALIDATION,
    name: 'isString',
    target,
    propertyName: 'name',
    validator: { validate: value => typeof value === 'string' },
    async: false,
    constraints: [],
    groups: [],
    each: false,
  };
  const data = { version: 1, validations: new Map([[target, [rule]]]), constraints: new Map() };
  Reflect.set(globalThis, RULES, data);
}

/** Gives a class a rule as class-validator 1.x does with standard decorators. */
function decorateInMetadata(target: AnyClass): void {
  Object.defineProperty(target, METADATA, { value: { [ENTRIES]: [{ name: 'isString', propertyName: 'name' }] } });
}

describe.each([
  ['experimentalDecorators', decorateOnGlobalObject],
  ['standard decorators', decorateInMetadata],
])('a class that class-validator 1.x decorated with %s', (_name, decorate) => {
  afterEach(() => {
    Reflect.deleteProperty(globalThis, RULES);
  });

  const refusal = (name: string): TypeError =>
    new TypeError(
      `${name} is decorated with class-validator 1.x, which this version cannot read: ` +
        'use one version of @kken94/class-validator.',
    );

  it('is refused, also when the validation accepts unknown values', async () => {
    class User {
      name: unknown = 1;
    }
    decorate(User);

    expect(() => validateSync(new User())).toThrow(refusal('User'));
    expect(() => validateSync(new User(), { forbidUnknownValues: false })).toThrow(refusal('User'));
    await expect(validate(new User(), { forbidUnknownValues: false })).rejects.toEqual(refusal('User'));
  });

  it('is refused as the ancestor of a class of this version, by the validation, the schemas and the mapped types', () => {
    class User {
      name: unknown = 1;
    }
    decorate(User);
    class Admin extends User {
      @IsString() role = 'admin';
    }

    expect(() => validateSync(new Admin())).toThrow(refusal('User'));
    expect(() => targetConstructorToSchema(Admin)).toThrow(refusal('User'));
    expect(() => PartialType(Admin)).toThrow(refusal('User'));
  });

  it('is refused without a name', () => {
    const Anonymous = (() => class {})();
    decorate(Anonymous);

    expect(() => validateSync(new Anonymous())).toThrow(refusal('An anonymous class'));
  });

  it('leaves the other classes alone', () => {
    class User {
      name: unknown = 1;
    }
    decorate(User);
    class Post {
      @IsString() title: unknown = 1;
    }

    expect(validateSync(new Post()).map(error => error.property)).toEqual(['title']);
  });
});

describe('the data of class-validator 1.x', () => {
  it('is never created by this version', () => {
    class Post {
      @IsString() title = 'a';
    }

    expect(validateSync(new Post())).toEqual([]);
    expect(getMetadataStorage().getTargetValidationMetadatas(Post, false, false)).toHaveLength(1);
    expect(Reflect.has(globalThis, RULES)).toBe(false);
  });
});
