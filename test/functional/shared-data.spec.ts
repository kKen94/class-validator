import * as api from '../../src/index';
import {
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
  Validate,
  ValidationDepthExceededError,
  ValidationError,
  ValidationTypes,
  ValidatorConstraint,
  getMetadataStorage,
  registerDecorator,
  useContainer,
  validateSync,
} from '../../src/index';
import type { ValidationMetadata, ValidatorConstraintInterface } from '../../src/index';
import type { SharedData } from '../../src/metadata/shared-data';

// The rules that class-validator shares with its other copies in one process, such as its ESM and its CommonJS build
// or a second install, as docs/metadata.md documents them: plain data under a registered symbol of the global object, which
// each copy reads and changes with code of its own.
const KEY = Symbol.for('@kken94/class-validator.metadata-storage.v2');
const CONTAINER_KEY = Symbol.for('@kken94/class-validator.container.v2');

type Api = typeof api;

/** The shared data, which the first lookup creates when no copy has created it yet. */
function sharedData(): SharedData {
  getMetadataStorage().getTargets();
  return Reflect.get(globalThis, KEY) as SharedData;
}

/** Loads another copy of the library, with modules of its own, as a second build or a second install would be. */
async function loadCopy(): Promise<Api> {
  let copy: Api | undefined;
  await jest.isolateModulesAsync(async () => {
    copy = await import('../../src/index');
  });
  if (copy === undefined) throw new Error('The copy did not load.');
  return copy;
}

/** Runs a function with another value under a key of the global object, as if another copy had left it there. */
function withGlobalValue(key: symbol, value: unknown, run: () => void): void {
  const original: unknown = Reflect.get(globalThis, key);
  Reflect.set(globalThis, key, value);
  try {
    run();
  } finally {
    Reflect.set(globalThis, key, original);
  }
}

function constraintsOf(errors: ValidationError[]): unknown[] {
  return errors.map(error => error.constraints);
}

describe('shared data', () => {
  it('is a plain object of version 2 on the global object, which holds the rules, not the storage', () => {
    const data = sharedData();

    expect(Object.getPrototypeOf(data)).toBe(Object.prototype);
    expect(data).not.toBe(getMetadataStorage());
    expect(data.version).toBe(2);
    expect(data.validations).toBeInstanceOf(Map);
    expect(data.constraints).toBeInstanceOf(Map);
    expect(data.imported).toBeInstanceOf(WeakSet);
    expect(data.places).toBeInstanceOf(WeakMap);
    expect(typeof data.lastPlace).toBe('number');
  });

  it('holds the rules of each class and the constraint classes as plain objects', () => {
    @ValidatorConstraint({ name: 'isSlug' })
    class IsSlug implements ValidatorConstraintInterface {
      validate(value: unknown): boolean {
        return typeof value === 'string' && /^[a-z-]+$/.test(value);
      }
    }

    class Page {
      @MaxLength(20)
      @Validate(IsSlug)
      slug = 'home';
    }
    // Standard decorators leave their rules on the class: they enter the shared data at the first lookup.
    expect(validateSync(new Page())).toEqual([]);

    const rules = sharedData().validations.get(Page) ?? [];
    expect(rules.map(rule => Object.getPrototypeOf(rule) as unknown)).toEqual([Object.prototype, Object.prototype]);
    expect(rules).toMatchObject([
      { name: 'maxLength', target: Page, propertyName: 'slug', constraints: [20] },
      { constraintCls: IsSlug, target: Page, propertyName: 'slug', constraints: [] },
    ]);
    const constraints = sharedData().constraints.get(IsSlug) ?? [];
    expect(constraints).toEqual([{ target: IsSlug, name: 'isSlug', async: false }]);
    expect(Object.getPrototypeOf(constraints[0])).toBe(Object.prototype);
  });

  it('names the public classes by a key of the major version, by which the copies recognize the instances', () => {
    const key = Symbol.for('@kken94/class-validator.class-name.v2');

    expect(Reflect.get(new ValidationError(), key)).toBe('ValidationError');
    expect(Reflect.get(new ValidationDepthExceededError(1), key)).toBe('ValidationDepthExceededError');
  });

  it('gives each copy of the library a storage of its own, over the same rules', async () => {
    class Post {
      @MinLength(3)
      title = 'ab';
    }
    const copy = await loadCopy();

    expect(copy.getMetadataStorage()).not.toBe(getMetadataStorage());
    expect(constraintsOf(copy.validateSync(new Post()))).toEqual([
      { minLength: 'title must be longer than or equal to 3 characters' },
    ]);

    class Comment {
      @copy.IsNotEmpty()
      text = '';
    }
    expect(constraintsOf(validateSync(new Comment()))).toEqual([{ isNotEmpty: 'text should not be empty' }]);
  });

  it('keeps the rules of a property in the order of its decorators, whichever copy each one comes from', async () => {
    const copy = await loadCopy();

    class Code {
      @IsString()
      @copy.MaxLength(3)
      @IsNotEmpty()
      value = 'long';
    }

    const names = (storage: Api['getMetadataStorage']): (string | undefined)[] =>
      storage()
        .getTargetValidationMetadatas(Code, false, false)
        .map(rule => rule.name);
    expect(names(getMetadataStorage)).toEqual(['isString', 'maxLength', 'isNotEmpty']);
    expect(names(copy.getMetadataStorage)).toEqual(['isString', 'maxLength', 'isNotEmpty']);
  });

  it('is read at each call, so that every copy works on the rules the global object holds', () => {
    class Draft {
      title = 1;
    }
    const rule = {
      name: 'isText',
      validator: { validate: (value: unknown) => typeof value === 'string' },
      options: { message: '$property is not text' },
    };

    withGlobalValue(KEY, undefined, () => {
      registerDecorator({ ...rule, target: Draft, propertyName: 'title' });
      expect(constraintsOf(validateSync(new Draft()))).toEqual([{ isText: 'title is not text' }]);
    });

    // The rule went to the data that replaced the shared data for a while, not to the shared data.
    expect(sharedData().validations.has(Draft)).toBe(false);
  });

  it('uses the rules that another copy left, and adds to them', async () => {
    class Album {
      title: unknown = 1;
      cover: unknown = 2;
    }
    const isText = { validate: (value: unknown) => typeof value === 'string' };
    const message = '$property is not text';
    const title: ValidationMetadata = {
      type: ValidationTypes.CUSTOM_VALIDATION,
      name: 'isText',
      target: Album,
      propertyName: 'title',
      validator: isText,
      async: false,
      constraints: [],
      message,
      groups: [],
      each: false,
    };
    const left: SharedData = {
      version: 2,
      validations: new Map([[Album, [title]]]),
      constraints: new Map(),
      imported: new WeakSet(),
      places: new WeakMap(),
      lastPlace: 0,
      droppedKeys: new WeakMap(),
    };

    const copy = await loadCopy();
    withGlobalValue(KEY, left, () => {
      expect(constraintsOf(copy.validateSync(new Album()))).toEqual([{ isText: 'title is not text' }]);

      copy.registerDecorator({
        name: 'isText',
        target: Album,
        propertyName: 'cover',
        validator: isText,
        options: { message },
      });

      expect(Reflect.get(globalThis, KEY)).toBe(left);
      expect(left.validations.get(Album)?.map(rule => rule.propertyName)).toEqual(['title', 'cover']);
      expect(constraintsOf(validateSync(new Album()))).toEqual([
        { isText: 'title is not text' },
        { isText: 'cover is not text' },
      ]);
    });
  });

  const complete = {
    version: 2,
    validations: new Map(),
    constraints: new Map(),
    imported: new WeakSet(),
    places: new WeakMap(),
    lastPlace: 0,
    droppedKeys: new WeakMap(),
  };

  it.each([
    ['another version', { ...complete, version: 3 }],
    ['rules that are not a map', { ...complete, validations: {} }],
    ['constraint classes that are not a map', { ...complete, constraints: {} }],
    ['a field of another type', { ...complete, imported: [] }],
    ['places of another type', { ...complete, places: new Map() }],
    ['a missing field', { ...complete, lastPlace: undefined }],
    ['dropped keys of another type', { ...complete, droppedKeys: new Map() }],
    ['null', null],
    ['a value that is not an object', 'storage'],
  ])('refuses to use %s, and leaves it as it is', (_name, value) => {
    const copy = value !== null && typeof value === 'object' ? { ...value } : value;
    withGlobalValue(KEY, value, () => {
      expect(() => getMetadataStorage().getTargets()).toThrow(
        new TypeError(
          'The global object holds a value under Symbol(@kken94/class-validator.metadata-storage.v2) that this copy ' +
            'of class-validator cannot read: load copies of one major version only.',
        ),
      );
      expect(Reflect.get(globalThis, KEY)).toBe(value);
      expect(value).toEqual(copy);
    });
  });
});

describe('the container state', () => {
  afterEach(() => {
    useContainer(undefined);
  });

  it('is a plain object on the global object', () => {
    const container = { get: () => undefined };
    useContainer(container, { fallbackOnErrors: true });

    const state: unknown = Reflect.get(globalThis, CONTAINER_KEY);
    expect(Object.getPrototypeOf(state)).toBe(Object.prototype);
    expect(state).toEqual({ container, options: { fallbackOnErrors: true }, instances: expect.any(Map) });
  });

  it.each([
    ['a value that is not an object', 'container'],
    ['a container that is not an object', { container: 'none', options: {}, instances: new Map() }],
    ['a container that is null', { container: null, options: {}, instances: new Map() }],
    ['options that are null', { container: undefined, options: null, instances: new Map() }],
    ['options that are not an object', { container: undefined, options: true, instances: new Map() }],
    ['instances that are not a map', { container: undefined, options: {}, instances: {} }],
  ])('refuses to use %s, and leaves it in place', (_name, value) => {
    withGlobalValue(CONTAINER_KEY, value, () => {
      expect(() => {
        useContainer(undefined);
      }).toThrow(/^The global object holds a value under .* that this copy of class-validator cannot read/);
      expect(Reflect.get(globalThis, CONTAINER_KEY)).toBe(value);
    });
  });

  it('takes a container that is a class with a static get, as that of TypeDI is', () => {
    class Container {
      static get(): undefined {
        return undefined;
      }
    }
    withGlobalValue(CONTAINER_KEY, { container: Container, options: {}, instances: new Map() }, () => {
      expect(() => {
        useContainer(undefined);
      }).not.toThrow();
    });
  });
});
