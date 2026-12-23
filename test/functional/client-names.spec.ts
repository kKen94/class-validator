import {
  EqualsProperty,
  IsInt,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
  ValidateObject,
  ValidatePromise,
  toStandardSchema,
  validate,
  validateSync,
} from '../../src';
import type { AnyClass, ValidationArguments, ValidationError, ValidatorOptions } from '../../src';
import { errorsOf, failuresOf, messagesOf } from '../fixtures/failures';

/** The errors as plain data, as an API answers them. */
const asJson = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

/** A propertyPath that reads the keys of each property from a record by class. */
const keysFrom =
  (places: Map<AnyClass, Record<string, readonly string[]>>): ValidatorOptions['propertyPath'] =>
  (property, target) =>
    places.get(target)?.[property] ?? [];

class NewUser {
  @IsString() firstName: unknown = 1;
  @IsString() street: unknown = 2;
  @IsInt() houseNumber: unknown = 'x';
  @IsString() note: unknown = 3;
}

const userKeys = keysFrom(
  new Map([
    [NewUser, { firstName: ['first_name'], street: ['address', 'street'], houseNumber: ['address', 'number'] }],
  ]),
);

describe('the propertyPath option', () => {
  it('names the errors by the keys of the client, one level for each key', async () => {
    expect(asJson(await errorsOf(() => new NewUser(), { propertyPath: userKeys }))).toEqual([
      {
        property: 'first_name',
        value: 1,
        children: [],
        constraints: { isString: 'first_name must be a string' },
      },
      {
        property: 'address',
        children: [
          { property: 'street', value: 2, children: [], constraints: { isString: 'address.street must be a string' } },
          {
            property: 'number',
            value: 'x',
            children: [],
            constraints: { isInt: 'address.number must be an integer number' },
          },
        ],
      },
      { property: 'note', value: 3, children: [], constraints: { isString: 'note must be a string' } },
    ]);
  });

  it('gives a level that only a path made a property and children, and nothing else', async () => {
    const options = { propertyPath: userKeys, validationError: { target: true, constraintValues: true } };
    const [, address] = await errorsOf(() => new NewUser(), options);

    expect(Object.keys(address ?? {}).sort()).toEqual(['children', 'property']);
    expect(address?.children?.[0]?.target).toBeInstanceOf(NewUser);
  });

  it('names the issues of a Standard Schema, and the text of an error', () => {
    const schema = toStandardSchema(NewUser, { validator: { propertyPath: userKeys } });

    expect(schema['~standard'].validate(new NewUser())).toEqual({
      issues: [
        { message: 'first_name must be a string', path: ['first_name'] },
        { message: 'address.street must be a string', path: ['address', 'street'] },
        { message: 'address.number must be an integer number', path: ['address', 'number'] },
        { message: 'note must be a string', path: ['note'] },
      ],
    });
    expect(validateSync(new NewUser(), { propertyPath: userKeys })[1]?.toString()).toBe(
      'An instance of an object has failed the validation:\n' +
        ' - property address.street has failed the following constraints: isString \n' +
        ' - property address.number has failed the following constraints: isInt \n',
    );
  });

  it('gives an error to the properties that share a key, and to the one that has that name', async () => {
    class Order {
      @IsString() street: unknown = 1;
      @MinLength(3) address: unknown = 'a';
      @IsInt() number: unknown = 'x';
    }
    const propertyPath = keysFrom(new Map([[Order, { street: ['address', 'street'], number: ['address', 'number'] }]]));

    expect(asJson(await errorsOf(() => new Order(), { propertyPath }))).toEqual([
      {
        property: 'address',
        value: 'a',
        children: [
          { property: 'street', value: 1, children: [], constraints: { isString: 'address.street must be a string' } },
          {
            property: 'number',
            value: 'x',
            children: [],
            constraints: { isInt: 'address.number must be an integer number' },
          },
        ],
        constraints: { minLength: 'address must be longer than or equal to 3 characters' },
      },
    ]);
  });

  it('gives one error with the failures of both to two properties read from one key, the later winning a key', async () => {
    class Search {
      @MinLength(5) @IsString() text: unknown = 'ab';
      @MinLength(9) @IsInt() words: unknown = 'abc';
    }
    const propertyPath = (): string[] => ['q'];
    const errors = await errorsOf(() => new Search(), { propertyPath, validationError: { constraintValues: true } });

    expect(asJson(errors)).toEqual([
      {
        property: 'q',
        value: 'abc',
        children: [],
        constraints: {
          minLength: 'q must be longer than or equal to 9 characters',
          isInt: 'q must be an integer number',
        },
        constraintValues: { minLength: [9] },
      },
    ]);
  });

  it('keeps the order of the first failure at each key', async () => {
    class Mixed {
      @IsString() a: unknown = 1;
      @IsString() b: unknown = 1;
      @IsString() c: unknown = 1;
      @IsString() fine: unknown = 'a';
    }
    const propertyPath = keysFrom(new Map([[Mixed, { fine: ['z'], a: ['x', 'first'], b: ['y'], c: ['x', 'last'] }]]));

    expect(failuresOf(await errorsOf(() => new Mixed(), { propertyPath }))).toEqual([
      'x.first: isString',
      'x.last: isString',
      'y: isString',
    ]);
  });

  it('names the items after the keys of their collection, and nested objects by their own class', async () => {
    class Line {
      @IsString() unitCode: unknown = 1;
    }
    class Order {
      @ValidateNested({ each: true }) orderLines: unknown = ['x', new Line()];
      @IsString({ each: 'record' }) notes: unknown = { en: 1, 'a b': 2 };
      @ValidateNested() mainLine: unknown = new Line();
    }
    const propertyPath = keysFrom(
      new Map<AnyClass, Record<string, string[]>>([
        [Order, { orderLines: ['data', 'lines'], notes: ['x-notes'] }],
        [Line, { unitCode: ['unit', 'code'] }],
      ]),
    );
    const errors = await errorsOf(() => new Order(), { propertyPath });

    expect(messagesOf(errors)).toEqual([
      'data.lines[0] must be an object',
      'unit.code must be a string',
      '"x-notes".en must be a string',
      '"x-notes"["a b"] must be a string',
      'unit.code must be a string',
    ]);
    expect(failuresOf(errors)).toEqual([
      'data.lines.0: nestedValidation',
      'data.lines.1.unit.code: isString',
      'x-notes.en: isString',
      'x-notes.a b: isString',
      'mainLine.unit.code: isString',
    ]);
  });

  it('is asked for the properties that fail, with their class and their object, and for no other', async () => {
    class Line {
      @IsString() code: unknown = 1;
      @IsString() fine: unknown = 'a';
    }
    class SpecialLine extends Line {}
    @ValidateObject({ validate: () => false }, { name: 'whole', properties: [], property: 'total' })
    @ValidateObject({ validate: () => false }, { name: 'itself', properties: [] })
    class Order {
      @ValidateNested({ each: true }) lines: unknown = [new SpecialLine()];
      @IsString({ each: true }) tags: unknown = [1];
      @IsString() title: unknown = 'a';
      @IsInt() total = 0;
    }
    const asked = new Set<string>();
    const objects: unknown[] = [];
    const propertyPath = (property: string, target: AnyClass, object: object): string[] => {
      asked.add(`${target.name}.${property}`);
      objects.push(object);
      return [property];
    };
    const body: object = JSON.parse('{ "extra": 1, "__proto__": 2 }');
    const order = new Order();
    for (const [key, value] of Object.entries(body)) Object.defineProperty(order, key, { value, enumerable: true });

    const errors = await validate(order, { propertyPath, whitelist: true, forbidNonWhitelisted: true });

    expect([...asked].sort()).toEqual([
      'Order.__proto__',
      'Order.extra',
      'Order.lines',
      'Order.tags',
      'Order.total',
      'SpecialLine.code',
    ]);
    expect(new Set(objects)).toEqual(new Set([order, (order.lines as object[])[0]]));
    expect(failuresOf(errors)).toEqual([
      'extra: whitelistValidation',
      '__proto__: whitelistValidation',
      'lines.0.code: isString',
      'tags.0: isString',
      'total: whole',
      ': itself',
    ]);
  });

  it('gives the name in the class for an empty list, and for anything that is no list', async () => {
    // A name looked up in an object literal finds what the literal inherits, such as its constructor.
    const names = { note: 'remark' } as unknown as Record<string, readonly string[]>;
    const body = (): object => Object.assign(new NewUser(), { constructor: 1, toString: 2 });
    const options = { whitelist: true, forbidNonWhitelisted: true };

    for (const propertyPath of [() => [], (property: string) => names[property] as readonly string[]]) {
      expect((await errorsOf(body, { ...options, propertyPath })).map(error => error.property)).toEqual([
        'constructor',
        'toString',
        'firstName',
        'street',
        'houseNumber',
        'note',
      ]);
    }
  });

  it('takes any string as a key: an empty one, or one that an object inherits', async () => {
    class Holder {
      @IsString() a: unknown = 1;
      @IsString() b: unknown = 1;
      @IsString() c: unknown = 1;
      @IsString() d: unknown = 1;
    }
    const propertyPath = keysFrom(
      new Map([[Holder, { a: ['__proto__', 'x'], b: ['constructor'], c: [''], d: ['__proto__', ''] }]]),
    );
    const schema = toStandardSchema(Holder, { validator: { propertyPath } });

    expect(messagesOf(await errorsOf(() => new Holder(), { propertyPath }))).toEqual([
      '__proto__.x must be a string',
      '__proto__[""] must be a string',
      'constructor must be a string',
      '"" must be a string',
    ]);
    const { issues } = await schema['~standard'].validate(new Holder());
    expect(issues?.map(issue => issue.path)).toEqual([['__proto__', 'x'], ['__proto__', ''], ['constructor'], ['']]);
  });

  it('does not change what the rules receive, nor the properties that the options and the object rules name', async () => {
    const seen: ValidationArguments[] = [];
    @ValidateObject(
      { validate: () => false, defaultMessage: () => '$property is wrong in $target' },
      { name: 'whole', properties: ['fine'], property: 'firstName' },
    )
    class User {
      @IsString({
        message: args => {
          seen.push(args);
          return `$property: ${args.property}`;
        },
      })
      firstName: unknown = 1;
      @IsString() fine: unknown = 'a';
    }
    const propertyPath = keysFrom(new Map([[User, { firstName: ['first_name'], fine: ['Fine'] }]]));

    expect(messagesOf(await errorsOf(() => new User(), { propertyPath, properties: ['firstName', 'fine'] }))).toEqual([
      'first_name: firstName',
      'first_name is wrong in User',
    ]);
    expect(seen.map(args => args.property)).toEqual(['firstName', 'firstName']);
  });

  it('names the value of a promise as any other', async () => {
    class Later {
      @ValidatePromise() @IsString() title: unknown = Promise.resolve(1);
    }

    expect(messagesOf(await validate(new Later(), { propertyPath: () => ['the_title'] }))).toEqual([
      'the_title must be a string',
    ]);
  });

  it('makes the validation reject, or throw, with what it throws', async () => {
    const failure = new Error('no metadata');
    const propertyPath = (): string[] => {
      throw failure;
    };

    expect(() => validateSync(new NewUser(), { propertyPath })).toThrow(failure);
    await expect(validate(new NewUser(), { propertyPath })).rejects.toBe(failure);
  });

  it('is not asked for an object without a class, which keeps the names of its properties', () => {
    const bare = Object.assign(Object.create(null) as Record<string, unknown>, { name: 'n' });
    const propertyPath = jest.fn(() => ['other']);
    const errors = validateSync(bare, {
      propertyPath,
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: false,
    });

    expect(messagesOf(errors)).toEqual(['property name should not exist']);
    expect(propertyPath).not.toHaveBeenCalled();
  });
});

describe('the token of another property', () => {
  class Signup {
    @IsString() password: unknown = 'secret';
    @EqualsProperty('password') passwordConfirmation: unknown = 'other';
  }
  const propertyPath = keysFrom(
    new Map([[Signup, { password: ['credentials', 'password'], passwordConfirmation: ['password_confirmation'] }]]),
  );

  it('shows the name of the property for the client, as @EqualsProperty() does', async () => {
    expect(messagesOf(await errorsOf(() => new Signup(), { propertyPath }))).toEqual([
      'password_confirmation must match credentials.password',
    ]);
    expect(messagesOf(await errorsOf(() => new Signup()))).toEqual(['passwordConfirmation must match password']);
  });

  it('works in every message, for an item too, and ends at the first closing brace', async () => {
    class Form {
      @IsInt({ message: 'not as $property{firstName}, $property{houseNumber} or $property{none}' }) a: unknown = 'x';
      @IsInt({ each: true, message: '$property is not $property{firstName}' }) b: unknown = ['x'];
      @IsInt({ message: '$property{a}b} and $property{' }) c: unknown = 'x';
    }
    const names = keysFrom(new Map([[Form, { firstName: ['first_name'], houseNumber: ['address', 'number'] }]]));

    expect(messagesOf(await errorsOf(() => new Form(), { propertyPath: names }))).toEqual([
      'not as first_name, address.number or none',
      'b[0] is not first_name',
      'ab} and c{',
    ]);
  });

  it('takes a template of the messages option, such as one with the labels of a form', async () => {
    class Form {
      @IsString() firstName: unknown = 1;
      @IsString() street: unknown = 2;
      @IsString({ each: true }) aliases: unknown = [3];
      @EqualsProperty('password') passwordConfirmation: unknown = 'other';
      @EqualsProperty('street') billingStreet: unknown = 'other';
    }
    const labels = new Map([
      ['firstName', 'First name'],
      ['aliases', 'Aliases'],
      ['password', 'Password'],
      ['passwordConfirmation', 'Confirm password'],
    ]);
    const messages: ValidatorOptions['messages'] = ({ property, defaultMessage }) =>
      defaultMessage.replaceAll(
        /\$property(?:\{([^}]*)\})?/g,
        (token, other: string = property) => labels.get(other) ?? token,
      );
    const body = (): object => Object.assign(new Form(), { constructor: 1 });
    const propertyPath = keysFrom(new Map([[Form, { street: ['address', 'street'] }]]));

    // A name without a label is that of the client.
    expect(
      messagesOf(await errorsOf(body, { messages, propertyPath, whitelist: true, forbidNonWhitelisted: true })),
    ).toEqual([
      'property constructor should not exist',
      'First name must be a string',
      'address.street must be a string',
      'Aliases must be a string',
      'Confirm password must match Password',
      'billingStreet must match address.street',
    ]);
  });
});

describe('the errors that share a key', () => {
  it('are found at once, however many the client sent', () => {
    class Empty {
      @MaxLength(5) name = 'a';
    }
    const body = Object.assign(
      new Empty(),
      Object.fromEntries(Array.from({ length: 200_000 }, (_, i) => [`k${i}`, i])),
    );
    const options: ValidatorOptions = { whitelist: true, forbidNonWhitelisted: true, maxErrors: Infinity };
    const own: ValidationError[] = validateSync(body, { ...options, propertyPath: property => [property] });
    const shared = validateSync(body, { ...options, propertyPath: property => ['all', property] });

    expect(own).toHaveLength(200_000);
    expect(shared).toHaveLength(1);
    expect(shared[0]?.children).toHaveLength(200_000);
  });
});
