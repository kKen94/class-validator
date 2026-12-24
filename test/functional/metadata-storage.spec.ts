import {
  IsNotEmpty,
  IsString,
  MaxLength,
  Validate,
  ValidationTypes,
  ValidatorConstraint,
  getMetadataStorage,
  registerDecorator,
  validateSync,
} from '../../src';
import type { ValidatorConstraintInterface } from '../../src';
import { getSharedData } from '../../src/metadata/shared-data';

// Tools such as schema generators read the rules of the decorators through these methods.
describe('metadata storage API', () => {
  class Post {
    @IsString({ each: true })
    @MaxLength(10, { groups: ['create'] })
    tags: string[];
  }

  const namesOf = (always: boolean, strictGroups: boolean, groups?: string[]): (string | undefined)[] =>
    getMetadataStorage()
      .getTargetValidationMetadatas(Post, always, strictGroups, groups)
      .map(metadata => metadata.name);

  it('lists the rules of a class that apply with the options of a validation, in the order they are written', () => {
    expect(namesOf(false, false)).toEqual(['isString', 'maxLength']);
    expect(namesOf(false, true)).toEqual(['isString']);
    expect(namesOf(false, false, ['create'])).toEqual(['maxLength']);
    expect(namesOf(true, false, ['update'])).toEqual(['isString']);
  });

  it('describes each rule with its options, and with empty constraints and groups when the decorator has none', () => {
    const [isString] = getMetadataStorage().getTargetValidationMetadatas(Post, false, false);

    expect(isString).toMatchObject({
      type: 'customValidation',
      name: 'isString',
      target: Post,
      propertyName: 'tags',
      constraints: [],
      groups: [],
      each: true,
      async: false,
    });
  });

  it('keeps the validator object of a built-in decorator on its rule, with no constraint class', () => {
    const [isString] = getMetadataStorage().getTargetValidationMetadatas(Post, false, false);

    const post = new Post();
    const place = { targetName: 'Post', object: post, property: 'tags', key: 0, root: post };
    const args = { value: 'a', constraints: [], context: undefined, ...place };
    expect(isString?.constraintCls).toBeUndefined();
    expect(isString?.validator?.validate('a', args)).toBe(true);
    expect(isString?.validator?.validate(1, args)).toBe(false);
  });

  it('describes a constraint class through the metadata of its @ValidatorConstraint', () => {
    @ValidatorConstraint({ name: 'isSlug', async: true })
    class IsSlug implements ValidatorConstraintInterface {
      validate(): Promise<boolean> {
        return Promise.resolve(true);
      }
    }

    class Page {
      @Validate(IsSlug)
      slug: string;
    }

    const [slug] = getMetadataStorage().getTargetValidationMetadatas(Page, false, false);

    expect(slug).toMatchObject({ type: 'customValidation', constraintCls: IsSlug, validator: undefined });
    expect(getMetadataStorage().getTargetValidatorConstraints(IsSlug)).toMatchObject([
      { target: IsSlug, name: 'isSlug', async: true },
    ]);
  });

  it('finds no metadata for a class without @ValidatorConstraint', () => {
    class NotDecorated implements ValidatorConstraintInterface {
      validate(): boolean {
        return true;
      }
    }

    expect(getMetadataStorage().getTargetValidatorConstraints(NotDecorated)).toEqual([]);
  });

  it('lets a decorated property named like a member of Object.prototype keep its own rules', () => {
    class Entry {
      @IsString()
      toString = (): string => 'entry';
    }

    const grouped = getMetadataStorage().groupByPropertyName(
      getMetadataStorage().getTargetValidationMetadatas(Entry, false, false),
    );

    expect([...grouped]).toEqual([
      ['toString', [expect.objectContaining({ propertyName: 'toString', name: 'isString' })]],
    ]);
    expect(validateSync(new Entry()).map(error => error.constraints)).toEqual([
      { isString: 'toString must be a string' },
    ]);
  });

  it('groups the rules by property in the order of the class, whatever the names of the properties', () => {
    class Row {
      @IsString() name: unknown = 1;
      @IsString() 1: unknown = 1;
      @IsNotEmpty() name2: unknown = '';
      @IsString() ['__proto__']: unknown = 1;
    }
    registerDecorator({ target: Row, propertyName: 'name', name: 'isEven', validator: { validate: () => false } });
    const storage = getMetadataStorage();

    const grouped = storage.groupByPropertyName(storage.getTargetValidationMetadatas(Row, false, false));

    expect([...grouped].map(([property, rules]) => [property, rules.map(rule => rule.name)])).toEqual([
      ['name', ['isString', 'isEven']],
      ['1', ['isString']],
      ['name2', ['isNotEmpty']],
      ['__proto__', ['isString']],
    ]);
    expect(validateSync(new Row()).map(error => error.property)).toEqual(['name', '1', 'name2', '__proto__']);
  });

  it('finds no rules for a target that is not a class', () => {
    // Values that are not classes on purpose, which the type of the parameter does not allow.
    expect(getMetadataStorage().getTargetValidationMetadatas(undefined as any, false, false)).toEqual([]);
    expect(getMetadataStorage().getTargetValidationMetadatas('PostSchema' as any, false, false)).toEqual([]);
    expect(getMetadataStorage().getTargetObjectValidationMetadatas(undefined as any, false, false)).toEqual([]);
    // A function without a prototype, or with a null one, which has no ancestors.
    const Bare = function (): void {};
    Bare.prototype = null;
    for (const target of [() => undefined, Bare]) {
      expect(getMetadataStorage().getTargetValidationMetadatas(target as any)).toEqual([]);
    }
  });

  it('does not take Object, whose rules are those of the plain objects, for an ancestor of the classes', () => {
    class Named {
      @IsString() name = 'a';
    }
    registerDecorator({ name: 'never', target: Object, propertyName: 'name', validator: { validate: () => false } });
    try {
      expect(validateSync(new Named())).toEqual([]);
      expect(validateSync({ name: 'a' })[0]?.constraints).toHaveProperty('never');
    } finally {
      getSharedData().validations.delete(Object);
    }
  });

  it('finds the rules of the ancestors through prototypes that are not those of a class', () => {
    class Base {
      @IsString()
      name: unknown = 1;
    }
    class Child {}
    // A prototype without a constructor of its own between the two, as Object.create makes it.
    Object.setPrototypeOf(Child.prototype, Object.create(Base.prototype) as object);
    class Callable extends Function {
      @IsString()
      label: unknown = 1;
    }

    expect(getMetadataStorage().getTargetValidationMetadatas(Child, false, false)).toMatchObject([
      { target: Base, propertyName: 'name' },
    ]);
    // The prototype of Function is a function.
    expect(getMetadataStorage().getTargetValidationMetadatas(Callable, false, false)).toMatchObject([
      { target: Callable, propertyName: 'label' },
    ]);
  });

  it('keeps every @ValidatorConstraint of a class, in the order they ran', () => {
    @ValidatorConstraint({ name: 'second' })
    @ValidatorConstraint({ name: 'first' })
    class Twice implements ValidatorConstraintInterface {
      validate(): boolean {
        return true;
      }
    }

    expect(
      getMetadataStorage()
        .getTargetValidatorConstraints(Twice)
        .map(metadata => metadata.name),
    ).toEqual(['first', 'second']);
  });

  it('checks nothing for a custom rule added without a validator or a constraint class', () => {
    class Target {
      value = 1;
    }
    getMetadataStorage().addValidationMetadata({
      type: ValidationTypes.CUSTOM_VALIDATION,
      target: Target,
      propertyName: 'value',
      async: false,
      constraints: [],
      groups: [],
      each: false,
    });

    expect(validateSync(new Target())).toEqual([]);
  });
});
