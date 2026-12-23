import { IsInt, IsString, Length, ValidateNested, toStandardSchema, validate, validateSync } from '../../src';
import type { ValidationError } from '../../src';

/** The paths of the failed constraints, such as `photos.first.title: isString`. */
function failures(errors: ValidationError[], parent = ''): string[] {
  return errors.flatMap(error => {
    const path = parent && error.property ? `${parent}.${error.property}` : parent || error.property;
    const own = Object.keys(error.constraints ?? {}).map(key => `${path}: ${key}`);
    return [...own, ...failures(error.children ?? [], path)];
  });
}

class Photo {
  @IsString() title: unknown = 'a photo';
}

describe("a record, a plain object whose values the rules with each: 'record' check", () => {
  it('has each of its values checked, and named by its key', () => {
    class Labels {
      @IsString({ each: 'record' }) names: unknown = { first: 'a', second: 2 };
      @Length(2, 3, { each: 'record' }) codes: unknown = { 'short one': 'a', fine: 'ab' };
    }
    const errors = validateSync(new Labels());

    expect(failures(errors)).toEqual(['names.second: isString', 'codes.short one: isLength']);
    expect(errors[1]?.children?.[0]?.constraints).toEqual({
      isLength: 'codes["short one"] must be longer than or equal to 2 characters',
    });
    expect(validateSync(Object.assign(new Labels(), { names: { a: 'a' }, codes: {} }))).toEqual([]);
  });

  it("has each of its values validated by @ValidateNested({ each: 'record' })", async () => {
    class Album {
      @ValidateNested({ each: 'record' }) photos: unknown = {
        first: new Photo(),
        second: Object.assign(new Photo(), { title: 1 }),
      };
    }

    expect(failures(await validate(new Album()))).toEqual(['photos.second.title: isString']);
  });

  it('names its values by key in the paths of the issues of a Standard Schema', async () => {
    class Album {
      @ValidateNested({ each: 'record' }) photos: unknown = {
        first: new Photo(),
        2: Object.assign(new Photo(), { title: 1 }),
      };
    }

    await expect(Promise.resolve(toStandardSchema(Album)['~standard'].validate(new Album()))).resolves.toEqual({
      issues: [{ message: 'title must be a string', path: ['photos', '2', 'title'] }],
    });
  });

  it('may have no prototype, and keys such as __proto__ and constructor', () => {
    class Album {
      @ValidateNested({ each: 'record' }) photos: unknown;
      @IsInt({ each: 'record' }) counts: unknown;
    }
    const photos = Object.assign(Object.create(null) as object, { only: Object.assign(new Photo(), { title: 2 }) });
    const counts: unknown = JSON.parse('{"__proto__": "x", "constructor": 1, "toString": 2}');
    const errors = validateSync(Object.assign(new Album(), { photos, counts }));

    expect(failures(errors)).toEqual(['photos.only.title: isString', 'counts.__proto__: isInt']);
    expect(Object.getPrototypeOf(counts)).toBe(Object.prototype);
  });

  it('is a value to reject without each, as any object without a class', () => {
    class Album {
      @ValidateNested() photos: unknown = { first: new Photo() };
    }

    expect(failures(validateSync(new Album()))).toEqual(['photos: unknownValue']);
  });

  it('is never an instance of a class', () => {
    class Wrapper {
      value = 'a';
    }
    class Holder {
      @IsString({ each: 'record' }) wrapped: unknown = new Wrapper();
    }

    expect(validateSync(new Holder()).map(error => error.constraints)).toEqual([
      { isObject: 'wrapped must be an object' },
    ]);
  });

  it('is iterated as the value of the property only, never as an item of a collection', () => {
    class Shelf {
      @ValidateNested({ each: true }) albums: unknown = [{ first: new Photo() }];
    }

    expect(failures(validateSync(new Shelf()))).toEqual(['albums.0: unknownValue']);
  });
});
