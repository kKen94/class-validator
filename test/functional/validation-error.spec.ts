import { IsString, IsUrl, IsOptional, ValidateNested, MinLength } from '../../src/decorator/decorators';
import { ValidationError, validate, validateSync } from '../../src';

/**
 * TODO: needs to split these test into
 *   - testing basic toString
 *   - testing nested objects
 *   - testing arrays
 *   - testing color codes?
 */
describe('ValidationError', () => {
  it('should correctly log error message without ANSI escape codes', async () => {
    class NestedClass {
      @IsString()
      public name: string;

      @IsUrl()
      public url: string;

      @IsOptional()
      @ValidateNested()
      public insideNested: NestedClass;

      constructor(url: string, name: any, insideNested?: NestedClass) {
        this.url = url;
        this.name = name;
        this.insideNested = insideNested;
      }
    }

    class RootClass {
      @IsString()
      @MinLength(15)
      public title: string;

      @ValidateNested()
      public nestedObj: NestedClass;

      @ValidateNested({ each: true })
      public nestedArr: NestedClass[];

      constructor() {
        this.title = 5 as any;
        this.nestedObj = new NestedClass('invalid-url', 5, new NestedClass('invalid-url', 5));
        this.nestedArr = [new NestedClass('invalid-url', 5), new NestedClass('invalid-url', 5)];
      }
    }

    // The target gives the name of the class in the first line.
    const validationErrors = await validate(new RootClass(), { validationError: { target: true } });
    expect(validationErrors).toHaveLength(3);
    expect(validationErrors[0].toString()).toEqual(
      'An instance of RootClass has failed the validation:\n' +
        ' - property title has failed the following constraints: minLength, isString \n'
    );
    expect(validationErrors[1].toString()).toEqual(
      'An instance of RootClass has failed the validation:\n' +
        ' - property nestedObj.name has failed the following constraints: isString \n' +
        ' - property nestedObj.url has failed the following constraints: isUrl \n' +
        ' - property nestedObj.insideNested.name has failed the following constraints: isString \n' +
        ' - property nestedObj.insideNested.url has failed the following constraints: isUrl \n'
    );
    expect(validationErrors[2].toString()).toEqual(
      'An instance of RootClass has failed the validation:\n' +
        ' - property nestedArr[0].name has failed the following constraints: isString \n' +
        ' - property nestedArr[0].url has failed the following constraints: isUrl \n' +
        ' - property nestedArr[1].name has failed the following constraints: isString \n' +
        ' - property nestedArr[1].url has failed the following constraints: isUrl \n'
    );
    expect(validationErrors[0].toString({ showConstraintMessages: true })).toEqual(
      'An instance of RootClass has failed the validation:\n' +
        ' - property title has failed the following constraints: title must be longer than or equal to 15 characters, title must be a string \n'
    );
    expect(validationErrors[1].toString({ showConstraintMessages: true })).toEqual(
      'An instance of RootClass has failed the validation:\n' +
        ' - property nestedObj.name has failed the following constraints: name must be a string \n' +
        ' - property nestedObj.url has failed the following constraints: url must be a URL address \n' +
        ' - property nestedObj.insideNested.name has failed the following constraints: name must be a string \n' +
        ' - property nestedObj.insideNested.url has failed the following constraints: url must be a URL address \n'
    );
    expect(validationErrors[2].toString({ showConstraintMessages: true })).toEqual(
      'An instance of RootClass has failed the validation:\n' +
        ' - property nestedArr[0].name has failed the following constraints: name must be a string \n' +
        ' - property nestedArr[0].url has failed the following constraints: url must be a URL address \n' +
        ' - property nestedArr[1].name has failed the following constraints: name must be a string \n' +
        ' - property nestedArr[1].url has failed the following constraints: url must be a URL address \n'
    );
  });

  describe('toString options', () => {
    class Author {
      @MinLength(3)
      name = 'Al';
    }

    class Book {
      @IsString()
      title: unknown = 1;

      @ValidateNested()
      author = new Author();
    }

    it('makes the property names and the constraints bold with decorate', () => {
      const [title] = validateSync(new Book(), { validationError: { target: true } });

      expect(title.toString({ decorate: true })).toEqual(
        'An instance of \x1b[1mBook\x1b[22m has failed the validation:\n' +
          ' - property \x1b[1mtitle\x1b[22m has failed the following constraints: \x1b[1misString\x1b[22m \n'
      );
    });

    it('combines decorate with the messages of the constraints', () => {
      const [, author] = validateSync(new Book(), { validationError: { target: true } });

      expect(author.toString({ decorate: true, showConstraintMessages: true })).toEqual(
        'An instance of \x1b[1mBook\x1b[22m has failed the validation:\n' +
          ' - property \x1b[1mauthor.name\x1b[22m has failed the following constraints: ' +
          '\x1b[1mname must be longer than or equal to 3 characters\x1b[22m \n'
      );
    });

    it('names no class when the error does not expose the validated object', () => {
      const [title] = validateSync(new Book());

      expect(title.toString()).toEqual(
        'An instance of an object has failed the validation:\n' +
          ' - property title has failed the following constraints: isString \n'
      );
    });

    it('describes a nested value without rules under the property that holds it', () => {
      class Shelf {
        @ValidateNested()
        book: object = {};
      }

      const [book] = validateSync(new Shelf());

      expect(book.toString()).toEqual(
        'An instance of an object has failed the validation:\n' +
          ' - property book has failed the following constraints: unknownValue \n'
      );
    });

    it('describes the nested errors of an error that only shares the prototype of ValidationError', () => {
      // Deserialized errors get the prototype back at the root only; their children stay plain objects.
      const [, author] = validateSync(new Book());
      const copy = Object.setPrototypeOf(
        JSON.parse(JSON.stringify(author)),
        ValidationError.prototype
      ) as ValidationError;

      expect(copy.toString()).toEqual(
        'An instance of an object has failed the validation:\n' +
          ' - property author.name has failed the following constraints: minLength \n'
      );
    });
  });
});
