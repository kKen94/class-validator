import { ArrayMinSize, IsString, IsUrl, IsOptional, ValidateNested, MinLength } from '../../src/decorators/index';
import { ValidationError, validate, validateSync } from '../../src';

/** The character of a code point, written by its number so that this file holds no invisible character. */
const char = (code: number): string => String.fromCodePoint(code);

describe('ValidationError', () => {
  it('should correctly log error message without ANSI escape codes', async () => {
    class NestedClass {
      @IsString()
      public name: string;

      @IsUrl()
      public url: string;

      @IsOptional()
      @ValidateNested()
      public insideNested?: NestedClass;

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
    expect(validationErrors[0]?.toString()).toEqual(
      'An instance of RootClass has failed the validation:\n' +
        ' - property title has failed the following constraints: isString, minLength \n',
    );
    expect(validationErrors[1]?.toString()).toEqual(
      'An instance of RootClass has failed the validation:\n' +
        ' - property nestedObj.name has failed the following constraints: isString \n' +
        ' - property nestedObj.url has failed the following constraints: isUrl \n' +
        ' - property nestedObj.insideNested.name has failed the following constraints: isString \n' +
        ' - property nestedObj.insideNested.url has failed the following constraints: isUrl \n',
    );
    expect(validationErrors[2]?.toString()).toEqual(
      'An instance of RootClass has failed the validation:\n' +
        ' - property nestedArr[0].name has failed the following constraints: isString \n' +
        ' - property nestedArr[0].url has failed the following constraints: isUrl \n' +
        ' - property nestedArr[1].name has failed the following constraints: isString \n' +
        ' - property nestedArr[1].url has failed the following constraints: isUrl \n',
    );
    expect(validationErrors[0]?.toString({ showConstraintMessages: true })).toEqual(
      'An instance of RootClass has failed the validation:\n' +
        ' - property title has failed the following constraints: title must be a string, title must be longer than or equal to 15 characters \n',
    );
    expect(validationErrors[1]?.toString({ showConstraintMessages: true })).toEqual(
      'An instance of RootClass has failed the validation:\n' +
        ' - property nestedObj.name has failed the following constraints: name must be a string \n' +
        ' - property nestedObj.url has failed the following constraints: url must be a URL address \n' +
        ' - property nestedObj.insideNested.name has failed the following constraints: name must be a string \n' +
        ' - property nestedObj.insideNested.url has failed the following constraints: url must be a URL address \n',
    );
    expect(validationErrors[2]?.toString({ showConstraintMessages: true })).toEqual(
      'An instance of RootClass has failed the validation:\n' +
        ' - property nestedArr[0].name has failed the following constraints: name must be a string \n' +
        ' - property nestedArr[0].url has failed the following constraints: url must be a URL address \n' +
        ' - property nestedArr[1].name has failed the following constraints: name must be a string \n' +
        ' - property nestedArr[1].url has failed the following constraints: url must be a URL address \n',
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

      expect(title?.toString({ decorate: true })).toEqual(
        'An instance of \x1b[1mBook\x1b[22m has failed the validation:\n' +
          ' - property \x1b[1mtitle\x1b[22m has failed the following constraints: \x1b[1misString\x1b[22m \n',
      );
    });

    it('combines decorate with the messages of the constraints', () => {
      const [, author] = validateSync(new Book(), { validationError: { target: true } });

      expect(author?.toString({ decorate: true, showConstraintMessages: true })).toEqual(
        'An instance of \x1b[1mBook\x1b[22m has failed the validation:\n' +
          ' - property \x1b[1mauthor.name\x1b[22m has failed the following constraints: ' +
          '\x1b[1mname must be longer than or equal to 3 characters\x1b[22m \n',
      );
    });

    it('names no class when the error does not expose the validated object', () => {
      const [title] = validateSync(new Book());

      expect(title?.toString()).toEqual(
        'An instance of an object has failed the validation:\n' +
          ' - property title has failed the following constraints: isString \n',
      );
    });

    it('describes a nested value without rules under the property that holds it', () => {
      class Shelf {
        @ValidateNested()
        book: object = {};
      }

      const [book] = validateSync(new Shelf());

      expect(book?.toString()).toEqual(
        'An instance of an object has failed the validation:\n' +
          ' - property book has failed the following constraints: unknownValue \n',
      );
    });

    it('describes the nested errors of an error that only shares the prototype of ValidationError', () => {
      // Deserialized errors get the prototype back at the root only; their children stay plain objects.
      const [, author] = validateSync(new Book());
      const copy = Object.setPrototypeOf(
        JSON.parse(JSON.stringify(author)),
        ValidationError.prototype,
      ) as ValidationError;

      expect(copy.toString()).toEqual(
        'An instance of an object has failed the validation:\n' +
          ' - property author.name has failed the following constraints: minLength \n',
      );
    });
  });

  describe('toString of nested failures', () => {
    class Item {
      @IsString()
      name: unknown = 1;
    }

    it('lists the failed constraints of a property, and then the failures nested in it', () => {
      class Order {
        @ArrayMinSize(2)
        @ValidateNested({ each: true })
        items = [new Item()];
      }

      const [items] = validateSync(new Order());

      expect(items?.toString()).toEqual(
        'An instance of an object has failed the validation:\n' +
          ' - property items has failed the following constraints: arrayMinSize \n' +
          ' - property items[0].name has failed the following constraints: isString \n',
      );
    });

    it('writes the positions of items in brackets, and quotes the names that are not identifiers', () => {
      class Order {
        @ValidateNested({ each: true })
        'line items' = new Map([
          ['01', new Item()],
          ['7', new Item()],
          ['a.b', new Item()],
        ]);
      }

      const [lineItems] = validateSync(new Order());

      expect(lineItems?.toString()).toEqual(
        'An instance of an object has failed the validation:\n' +
          ' - property "line items"["01"].name has failed the following constraints: isString \n' +
          ' - property "line items"[7].name has failed the following constraints: isString \n' +
          ' - property "line items"["a.b"].name has failed the following constraints: isString \n',
      );
    });

    it('writes the position of an item past the tenth in brackets too', () => {
      class Post {
        @IsString({ each: true }) tags: unknown = [...Array<string>(12).fill('a'), 1];
      }

      expect(String(validateSync(new Post())[0])).toContain('property tags[12] has failed');
    });

    it('escapes the control characters of the class name, the property names and the constraints', () => {
      const error = new ValidationError();
      error.target = { constructor: { name: `Forged${char(0x0a)}Name` } };
      error.property = `note${char(0x0a)} - property admin has failed`;
      error.constraints = { [`isClean${char(0x1b)}[2J`]: `bad${char(0x0d)}value` };

      expect(error.toString()).toEqual(
        'An instance of Forged\\nName has failed the validation:\n' +
          ' - property "note\\n - property admin has failed" has failed the following constraints: ' +
          'isClean\\u001b[2J \n',
      );
      expect(error.toString({ showConstraintMessages: true })).toContain(
        'has failed the following constraints: bad\\rvalue \n',
      );
      // The error keeps the name as it is.
      expect(error.property).toBe(`note${char(0x0a)} - property admin has failed`);
    });
  });
});

it('an error that an application makes is about an object as a whole until it has a property', () => {
  expect(new ValidationError().property).toBe('');
});

describe('a class that extends ValidationError', () => {
  class FormError extends ValidationError {}

  it('is the class of its own instances only', () => {
    expect(new FormError()).toBeInstanceOf(FormError);
    expect(new FormError()).toBeInstanceOf(ValidationError);
    expect(new ValidationError()).not.toBeInstanceOf(FormError);
    expect(undefined).not.toBeInstanceOf(ValidationError);
  });
});
