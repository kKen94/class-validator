import { IsString, MaxLength, Validate, ValidatorConstraint, getMetadataStorage, validateSync } from '../../src';
import type { ValidatorConstraintInterface } from '../../src';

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

  it('lists the rules of a class that apply with the options of a validation', () => {
    expect(namesOf(false, false)).toEqual(['maxLength', 'isString']);
    expect(namesOf(false, true)).toEqual(['isString']);
    expect(namesOf(false, false, ['create'])).toEqual(['maxLength']);
    expect(namesOf(true, false, ['update'])).toEqual(['isString']);
  });

  it('describes each rule with its options, and with empty constraints and groups when the decorator has none', () => {
    const [, isString] = getMetadataStorage().getTargetValidationMetadatas(Post, false, false);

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
    const [, isString] = getMetadataStorage().getTargetValidationMetadatas(Post, false, false);

    const args = { value: 'a', constraints: [], targetName: 'Post', object: new Post(), property: 'tags' };
    expect(isString.constraintCls).toBeUndefined();
    expect(isString.validator?.validate('a', args)).toBe(true);
    expect(isString.validator?.validate(1, args)).toBe(false);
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

  it('lets a decorated property named like a member of Object.prototype keep its own rules', () => {
    class Entry {
      @IsString()
      toString = (): string => 'entry';
    }

    const grouped = getMetadataStorage().groupByPropertyName(
      getMetadataStorage().getTargetValidationMetadatas(Entry, false, false)
    );

    expect(Object.entries(grouped)).toEqual([
      ['toString', [expect.objectContaining({ propertyName: 'toString', name: 'isString' })]],
    ]);
    expect('constructor' in grouped).toBe(false);
    expect(validateSync(new Entry()).map(error => error.constraints)).toEqual([
      { isString: 'toString must be a string' },
    ]);
  });

  it('finds no rules for a target that is not a class', () => {
    expect(getMetadataStorage().getTargetValidationMetadatas(undefined, false, false)).toEqual([]);
    expect(getMetadataStorage().getTargetValidationMetadatas('PostSchema' as any, false, false)).toEqual([]);
  });
});
