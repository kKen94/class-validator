import {
  AnyOf,
  EqualsProperty,
  IsArray,
  IsDate,
  IsDefined,
  IsEmail,
  IsEnum,
  IsInstance,
  IsInt,
  IsOptional,
  IsString,
  IsTuple,
  MinLength,
  Validate,
  ValidateBy,
  ValidateEach,
  ValidateIf,
  ValidateNested,
  ValidateObject,
  ValidatorConstraint,
  getMetadataStorage,
  useContainer,
  validate,
  validateSync,
} from '../../src';
import type { ValidationError, ValidatorConstraintInterface } from '../../src';
import { JSONSchema, targetConstructorToSchema, validationMetadatasToSchemas } from '../../src/json-schema';
import { IntersectionType, OmitType, PartialType, PickType } from '../../src/mapped-types';

/** The failed constraints, as `path: key` lines in alphabetical order. */
function failures(errors: ValidationError[], parent = ''): string[] {
  return errors
    .flatMap(error => {
      const path = parent && error.property ? `${parent}.${error.property}` : parent || error.property;
      const own = Object.keys(error.constraints ?? {}).map(key => `${path}: ${key}`);
      return [...own, ...failures(error.children ?? [], path)];
    })
    .sort();
}

@ValidatorConstraint({ name: 'knownRole' })
class KnownRole implements ValidatorConstraintInterface {
  constructor(private readonly roles: readonly unknown[] = [1, 2]) {}

  validate(value: unknown): boolean {
    return this.roles.includes(value);
  }
}

class Address {
  @IsString() city: unknown;
}

class Person {
  @IsString() @MinLength(2) name: unknown;
}

class CreateUser extends Person {
  @MinLength(3) override name: unknown = undefined;
  @IsEmail() email: unknown;
  @IsString() password: unknown;
  @EqualsProperty('password') confirmation: unknown;
  @Validate(KnownRole) role: unknown = 1;
  @IsString({ groups: ['admin'] }) note: unknown;
  @IsString({ each: true }) tags: unknown;
  @ValidateNested() address: unknown;

  @IsString()
  get display(): unknown {
    return this.name;
  }

  greet(): string {
    return `Hello, ${String(this.name)}`;
  }
}

/** The values of a valid user, without the class. */
function userValues(): Record<string, unknown> {
  return {
    name: 'Ada',
    email: 'ada@example.com',
    password: 'secret',
    confirmation: 'secret',
    role: 1,
    note: 'note',
    tags: ['a'],
    address: Object.assign(new Address(), { city: 'Rome' }),
  };
}

const invalid = {
  name: 5,
  email: 'not an email',
  password: 6,
  confirmation: 'other',
  role: 9,
  note: 7,
  tags: ['a', 8],
  address: Object.assign(new Address(), { city: 10 }),
};

describe('the classes of the mapped types', () => {
  it('take the rules of the properties they keep, inherited and replaced ones as the class validates them', () => {
    const user = Object.assign(new CreateUser(), invalid);
    const Picked = PickType(CreateUser, ['name', 'email', 'address']);
    const Omitted = OmitType(CreateUser, ['name', 'email', 'address']);
    const all = failures(validateSync(user)).filter(line => !line.startsWith('display'));

    expect(failures(validateSync(Object.assign(new Picked(), invalid)))).toEqual([
      'address.city: isString',
      'email: isEmail',
      'name: isString',
      'name: minLength',
    ]);
    expect(failures(validateSync(Object.assign(new Omitted(), invalid)))).toEqual(
      all.filter(line => !/^(name|email|address)\b/.test(line)),
    );
    expect(failures(validateSync(Object.assign(new Picked(), { ...invalid, name: 'Al' })))).toEqual([
      'address.city: isString',
      'email: isEmail',
      'name: minLength',
    ]);
    expect(validateSync(Object.assign(new Picked(), userValues()))).toEqual([]);
    expect(
      new Set(
        getMetadataStorage()
          .getTargetValidationMetadatas(Picked, false, false)
          .map(rule => rule.propertyName),
      ),
    ).toEqual(new Set(['name', 'email', 'address']));
  });

  it('keep the groups, each, the messages, the constraint classes and @EqualsProperty() of the rules', () => {
    const Omitted = OmitType(CreateUser, ['name']);
    const values = { ...userValues(), note: 1, tags: ['a', 2], confirmation: 'other', role: 2 };
    const errors = validateSync(Object.assign(new Omitted(), values), { groups: ['admin'] });

    expect(failures(errors)).toEqual(['note: isString']);
    expect(failures(validateSync(Object.assign(new Omitted(), values)))).toEqual([
      'confirmation: equalsProperty',
      'note: isString',
      'tags.1: isString',
    ]);
    expect(
      validateSync(Object.assign(new Omitted(), values)).find(error => error.property === 'tags')?.children?.[0]
        ?.constraints,
    ).toEqual({ isString: 'tags[1] must be a string' });
  });

  it('keep the rules of the values of a record, the conditions of the items and the whitelist option', () => {
    class Plugin {
      @IsString() name: unknown = 'a';
    }
    class Settings {
      @IsOptional({ each: true }) @IsInt({ each: true }) sizes: unknown = [1, null, 'x'];
      @IsString({ each: 'record' }) labels: unknown = { en: 'a', it: 2 };
      @ValidateNested({ whitelist: false }) plugin: unknown = Object.assign(new Plugin(), { extra: 1 });
      @IsString() title: unknown = 'a';
    }

    for (const Mapped of [
      PickType(Settings, ['sizes', 'labels', 'plugin']),
      OmitType(Settings, ['title']),
      PartialType(Settings),
      IntersectionType(Settings, Plugin),
    ]) {
      const settings = new Mapped() as { plugin?: unknown };
      const errors = failures(validateSync(settings, { whitelist: true }));

      expect(errors.filter(line => !line.startsWith('name'))).toEqual(['labels.it: isString', 'sizes.2: isInt']);
      expect(settings.plugin).toEqual({ name: 'a', extra: 1 });
    }
  });

  it('keep the lists of rules of @AnyOf(), @IsTuple() and @ValidateEach(), without calling their functions', () => {
    let calls = 0;
    const levels = (): object => {
      calls++;
      return { low: 1, high: 2 };
    };
    class Card {
      @IsString() number: unknown = '1';
    }
    class Order {
      @AnyOf([[IsInstance(Card), ValidateNested()], IsEnum(levels)]) payment: unknown = 'cash';
      @IsTuple([IsInt(), [IsOptional(), IsString()]]) size: unknown = ['a', null];
      @ValidateEach([IsInt({ each: true })]) rows: unknown = [[1], [2, 'x']];
      @IsString() note: unknown = 'a';
    }
    const mapped = [
      PickType(Order, ['payment', 'size', 'rows']),
      OmitType(Order, ['note']),
      PartialType(Order),
      IntersectionType(Order, Card),
    ];
    // A cycle of imports may leave the enum undefined until the modules are loaded.
    expect(calls).toBe(0);

    const expected = failures(validateSync(new Order()));
    expect(expected).toEqual(['payment: anyOf', 'rows.1.1: isInt', 'size.0: isInt']);
    for (const Mapped of mapped) {
      expect(failures(validateSync(new Mapped()))).toEqual(expected);
      const card = Object.assign(new Card(), { number: 1 });
      const errors = failures(validateSync(Object.assign(new Mapped(), { payment: card })));
      expect(errors.filter(line => line.startsWith('payment'))).toEqual(['payment.number: isString']);
    }
    expect(calls).toBe(1);

    const { note, ...kept } = targetConstructorToSchema(Order).properties ?? {};
    expect(note).toEqual({ type: 'string', default: 'a' });
    expect(targetConstructorToSchema(OmitType(Order, ['note'])).properties).toEqual(kept);
  });

  it('keep the message, the context, the validateIf option and always of the rules', () => {
    class Profile {
      @IsString({ message: 'custom $property', context: { code: 7 } })
      name: unknown = 1;

      @MinLength(3, { validateIf: (profile: Profile) => profile.name === 'check' })
      nick: unknown = 'a';

      @IsString({ groups: ['staff'], always: true })
      title: unknown = 2;
    }
    const Picked = PickType(Profile, ['name', 'nick', 'title']);
    const view = (errors: ValidationError[]): unknown =>
      errors.map(error => ({ property: error.property, constraints: error.constraints, contexts: error.contexts }));
    const expected = [
      { property: 'name', constraints: { isString: 'custom name' }, contexts: { isString: { code: 7 } } },
      { property: 'title', constraints: { isString: 'title must be a string' }, contexts: undefined },
    ];

    expect(view(validateSync(new Profile()))).toEqual(expected);
    expect(view(validateSync(new Picked()))).toEqual(expected);
    expect(view(validateSync(new Picked(), { groups: ['other'] }))).toEqual(
      view(validateSync(new Profile(), { groups: ['other'] })),
    );
    expect(view(validateSync(new Picked(), { groups: ['other'] }))).toEqual([expected[1]]);
    expect(failures(validateSync(Object.assign(new Picked(), { name: 'check' })))).toEqual([
      'nick: minLength',
      'title: isString',
    ]);
  });

  it('keep the async flag of a validator object, so that validateSync skips its rule', async () => {
    class Signup {
      @ValidateBy({ name: 'available', async: true, validator: { validate: () => Promise.resolve(false) } })
      name: unknown = 'ada';
    }
    const Picked = PickType(Signup, ['name']);

    expect(validateSync(new Signup())).toEqual([]);
    expect(validateSync(new Picked())).toEqual([]);
    expect(failures(await validate(new Picked()))).toEqual(['name: available']);
  });

  it('run the inherited rules of a property first, as the class does', () => {
    class Base {
      @IsString() name: unknown = 5;
    }
    class Derived extends Base {
      @MinLength(3) override name: unknown = 5;
    }
    const constraintsOf = (object: object): unknown =>
      validateSync(object, { stopAtFirstError: true }).map(error => error.constraints);

    expect(constraintsOf(new Derived())).toEqual([{ isString: 'name must be a string' }]);
    expect(constraintsOf(new (PartialType(Derived))())).toEqual(constraintsOf(new Derived()));
  });

  it('take constraint classes from the container, as the classes they come from do', async () => {
    const Picked = PickType(CreateUser, ['role']);
    useContainer({
      get: <T>(cls: unknown): T | undefined => (cls === KnownRole ? (new KnownRole([7]) as T) : undefined),
    });
    try {
      expect(failures(await validate(new Picked()))).toEqual(['role: knownRole']);
      expect(await validate(Object.assign(new Picked(), { role: 7 }))).toEqual([]);
    } finally {
      useContainer(undefined);
    }
  });

  it('leave out getters without setters and methods, which PickType refuses', () => {
    const Partial = PartialType(CreateUser);
    const partial = new Partial();

    expect('greet' in partial).toBe(false);
    expect('display' in partial).toBe(false);
    expect(
      getMetadataStorage()
        .getTargetValidationMetadatas(Partial, false, false)
        .map(rule => rule.propertyName),
    ).not.toContain('display');
    expect(() => PickType(CreateUser, ['display' as 'name'])).toThrow(
      new TypeError(
        "PickType(CreateUser, ['display']): display is a getter of CreateUser, which a mapped type cannot copy.",
      ),
    );
    expect(() => PickType(CreateUser, ['name', 'greet' as 'name'])).toThrow(
      new TypeError(
        "PickType(CreateUser, ['name', 'greet']): greet is a method of CreateUser, which a mapped type cannot copy.",
      ),
    );
  });

  it('keep a property named as a method that every object has', () => {
    class Named {
      @IsString() ['valueOf']: any = 1;
    }

    expect(failures(validateSync(new (PickType(Named, ['valueOf']))()))).toEqual(['valueOf: isString']);
  });

  it('take the rules of a class that extends null', () => {
    class Bare extends (null as unknown as new () => object) {}
    IsString()(Bare.prototype, 'name');

    expect(failures(validateSync(Object.assign(new (PartialType(Bare))(), { name: 1 })))).toEqual(['name: isString']);
  });

  it('copy a property with a getter and a setter as a data property', () => {
    class Temperature {
      #celsius = 0;

      @IsInt()
      get celsius(): unknown {
        return this.#celsius;
      }

      set celsius(value: unknown) {
        this.#celsius = value as number;
      }
    }
    const Picked = PickType(Temperature, ['celsius']);
    const picked = Object.assign(new Picked(), { celsius: 'warm' });

    expect(Object.getOwnPropertyDescriptor(picked, 'celsius')?.value).toBe('warm');
    expect(failures(validateSync(picked))).toEqual(['celsius: isInt']);
  });

  it('copy no declared types without reflect-metadata, which the library does not need', () => {
    expect('getMetadata' in Reflect).toBe(false);
    expect(failures(validateSync(Object.assign(new (PickType(CreateUser, ['email']))(), invalid)))).toEqual([
      'email: isEmail',
    ]);
  });

  it('are named after the helper and the classes, extend nothing and have none of their methods', () => {
    class Audit {
      @IsDate() createdAt: unknown;
    }

    expect(PartialType(CreateUser).name).toBe('PartialCreateUser');
    expect(PickType(CreateUser, ['name']).name).toBe('PickCreateUser');
    expect(OmitType(CreateUser, ['name']).name).toBe('OmitCreateUser');
    expect(IntersectionType(CreateUser, Audit, Address).name).toBe('IntersectionCreateUserAuditAddress');
    expect(new (PartialType(CreateUser))()).not.toBeInstanceOf(CreateUser);
    expect(Object.getPrototypeOf(PartialType(CreateUser))).toBe(Function.prototype);
    expect(Object.getOwnPropertyNames(PartialType(CreateUser).prototype)).toEqual(['constructor']);
  });

  it('refuse what is not a class, and keys that are not property names', () => {
    const arrow = (() => undefined) as unknown as typeof CreateUser;

    expect(() => PartialType(null as unknown as typeof CreateUser)).toThrow(
      new TypeError('PartialType() takes a class, not null.'),
    );
    expect(() => PickType(arrow, [])).toThrow(
      new TypeError('PickType() takes a class, not a function that is not a class.'),
    );
    expect(() => OmitType('User' as unknown as typeof CreateUser, [])).toThrow(
      new TypeError('OmitType() takes a class, not string.'),
    );
    expect(() => IntersectionType(CreateUser, undefined as unknown as typeof CreateUser)).toThrow(
      new TypeError('IntersectionType() takes a class, not undefined.'),
    );
    expect(() => IntersectionType(...([] as unknown as [typeof CreateUser]))).toThrow(
      new TypeError('IntersectionType() takes one class or more.'),
    );
    expect(() => PickType(CreateUser, 'name' as unknown as ['name'])).toThrow(
      new TypeError('PickType(CreateUser, keys) takes an array of property names.'),
    );
    expect(() => OmitType(CreateUser, [Symbol('name') as unknown as 'name'])).toThrow(
      new TypeError('OmitType(CreateUser, keys) takes property names, which are strings or numbers, not a symbol.'),
    );
    expect(
      Object.keys(
        new (PickType(
          class Indexed {
            0 = 'zero';
            1 = 'one';
          },
          [0 as never],
        ))(),
      ),
    ).toEqual(['0']);
  });
});

describe('PartialType()', () => {
  it('lets every property be missing or null, and validates the values given', () => {
    const Partial = PartialType(CreateUser);

    expect(validateSync(new Partial())).toEqual([]);
    expect(validateSync(Object.assign(new Partial(), { name: null, email: undefined }))).toEqual([]);
    expect(failures(validateSync(Object.assign(new Partial(), { name: 'Al', address: { city: 1 } })))).toEqual([
      'address: unknownValue',
      'name: minLength',
    ]);
  });

  it('validates null with skipNullProperties: false, and still lets a property be missing', () => {
    const Partial = PartialType(CreateUser, { skipNullProperties: false });

    expect(validateSync(new Partial())).toEqual([]);
    expect(failures(validateSync(Object.assign(new Partial(), { name: null })))).toEqual([
      'name: isString',
      'name: minLength',
    ]);
  });

  it('skips @IsDefined() on a missing value', () => {
    class Entity {
      @IsDefined() id: unknown;
    }

    expect(failures(validateSync(new Entity()))).toEqual(['id: isDefined']);
    expect(validateSync(new (PartialType(Entity))())).toEqual([]);
  });

  it('drops the rules of @ValidateObject(), which read properties that may now be missing', () => {
    @ValidateObject({ validate: () => false })
    class Checked {
      @IsString() name: unknown = 'a';
    }

    expect(failures(validateSync(new Checked()))).toEqual([': validateObject']);
    expect(validateSync(new (PartialType(Checked))())).toEqual([]);
    expect(validateSync(new (PickType(Checked, ['name']))())).toEqual([]);
    expect(validateSync(new (OmitType(Checked, []))())).toEqual([]);
  });
});

describe('IntersectionType()', () => {
  class Audit {
    @IsDate() createdAt: unknown;
    @MinLength(5) name: unknown;
  }

  it('gives each property the rules of every class that has some', () => {
    const Merged = IntersectionType(CreateUser, Audit);
    const merged = Object.assign(new Merged(), { ...userValues(), name: 'Adam', createdAt: 'yesterday' });

    expect(failures(validateSync(merged))).toEqual(['createdAt: isDate', 'name: minLength']);
    expect(validateSync(Object.assign(merged, { name: 'Adele', createdAt: new Date() }))).toEqual([]);
    expect(validateSync(Object.assign(merged, { name: 'Al' }))[0]?.constraints).toEqual({
      minLength: 'name must be longer than or equal to 5 characters',
    });
  });

  it('refuses a property that only some of the classes make conditional', () => {
    class OptionalName {
      @IsOptional() @IsString() name: unknown;
    }
    class WhenGiven {
      @ValidateIf((object: WhenGiven) => object.name !== '') @IsString() name: unknown;
    }

    expect(() => IntersectionType(CreateUser, OptionalName)).toThrow(
      new TypeError(
        'IntersectionType(CreateUser, OptionalName): name has rules in CreateUser and OptionalName, and only ' +
          'OptionalName makes them conditional, as @IsOptional() and @ValidateIf() do: a condition of one class would ' +
          'skip the rules of the other. Declare it in one class, or derive with PickType or OmitType first.',
      ),
    );
    expect(() => IntersectionType(OptionalName, WhenGiven, Audit)).toThrow(
      'IntersectionType(OptionalName, WhenGiven, Audit): name has rules in OptionalName, WhenGiven and Audit, and only ' +
        'OptionalName and WhenGiven make them conditional',
    );
  });

  it('refuses a condition of the items that would skip rules of another class, whatever else that class checks', () => {
    class OptionalItems {
      @IsOptional({ each: true }) @IsString({ each: true }) tags: unknown;
    }
    class LongItems {
      @IsArray() @MinLength(2, { each: true }) tags: unknown;
    }

    expect(() => IntersectionType(OptionalItems, LongItems)).toThrow(
      'IntersectionType(OptionalItems, LongItems): tags has rules in OptionalItems and LongItems, and only ' +
        'OptionalItems makes them conditional',
    );
  });

  it('compares the conditions of the items with the rules of the items only', () => {
    class Tags {
      @IsArray() tags: unknown = [null, 1];
    }
    class OptionalItems {
      @IsOptional({ each: true }) @IsString({ each: true }) tags: unknown;
    }
    class LongItems {
      @MinLength(2, { each: true }) tags: unknown;
    }
    class OptionalValues {
      @IsOptional({ each: 'record' }) @IsString({ each: 'record' }) tags: unknown;
    }

    const Merged = IntersectionType(OptionalItems, Tags);
    expect(failures(validateSync(new Merged()))).toEqual(['tags.1: isString']);
    expect(failures(validateSync(Object.assign(new Merged(), { tags: 'a' })))).toEqual(['tags: isArray']);
    expect(() => IntersectionType(OptionalItems, OptionalValues)).not.toThrow();
    expect(() => IntersectionType(OptionalItems, LongItems)).toThrow(
      'IntersectionType(OptionalItems, LongItems): tags has rules in OptionalItems and LongItems, and only ' +
        'OptionalItems makes them conditional',
    );
  });

  it('keeps every condition when all the classes make the property conditional', () => {
    class OptionalName {
      @IsOptional() @IsString() name: unknown;
    }
    class ShortName {
      @IsOptional() @MinLength(3) name: unknown;
    }
    const Merged = IntersectionType(OptionalName, ShortName);

    expect(validateSync(new Merged())).toEqual([]);
    expect(failures(validateSync(Object.assign(new Merged(), { name: 1 })))).toEqual([
      'name: isString',
      'name: minLength',
    ]);
  });

  it('keeps the rules of @ValidateObject() of every class', () => {
    @ValidateObject({ validate: (object: Range) => Number(object.low) < Number(object.high) }, { name: 'ordered' })
    class Range {
      @IsInt() low: unknown = 1;
      @IsInt() high: unknown = 2;
    }
    @ValidateObject({ validate: () => true }, { name: 'labelled' })
    class Label {
      @IsString() label: unknown = 'a';
    }
    const Merged = IntersectionType(Range, Label);

    expect(validateSync(new Merged())).toEqual([]);
    expect(failures(validateSync(Object.assign(new Merged(), { low: 3 })))).toEqual([': ordered']);
    expect(
      getMetadataStorage()
        .getTargetObjectValidationMetadatas(Merged, false, false)
        .map(rule => rule.name),
    ).toEqual(['ordered', 'labelled']);
  });

  it('keeps the properties that a rule of @ValidateObject() reads and the property it reports on', () => {
    @ValidateObject(
      { validate: (object: Range) => Number(object.low) < Number(object.high) },
      { name: 'ordered', properties: ['low', 'high'], property: 'high', message: 'high must be above low' },
    )
    class Range {
      @IsInt() low: unknown = 3;
      @IsInt() high: unknown = 2;
      @IsString() label: unknown = 1;
    }
    class Label {
      @IsString() note: unknown = 'a';
    }
    const summaryOf = (object: object): unknown =>
      validateSync(object).map(error => ({ property: error.property, constraints: error.constraints }));
    const expected = [
      { property: 'high', constraints: { ordered: 'high must be above low' } },
      { property: 'label', constraints: { isString: 'label must be a string' } },
    ];

    // The rule reads low and high only, so the failure of label does not skip it.
    expect(summaryOf(new Range())).toEqual(expected);
    expect(summaryOf(new (IntersectionType(Range, Label))())).toEqual(expected);
  });
});

describe('the initial values of the classes of mapped types', () => {
  it('are those of a new instance of each class, made for each instance', () => {
    let built = 0;
    class Defaults {
      @IsString({ each: true }) tags: unknown = ['default'];
      @IsInt() count: unknown = ++built;
      @IsString() unset: unknown;
    }
    const Partial = PartialType(Defaults);
    const first = new Partial();
    const second = new Partial();

    expect(first).toEqual({ tags: ['default'], count: 1 });
    expect(second).toEqual({ tags: ['default'], count: 2 });
    expect(first.tags).not.toBe(second.tags);
    expect(Object.keys(new (PickType(Defaults, ['count']))())).toEqual(['count']);
    expect(Object.keys(new (OmitType(Defaults, ['count']))())).toEqual(['tags']);
  });

  it('are left out for a class whose constructor throws, and come from the last class of an intersection', () => {
    class NeedsArguments {
      @IsString() name: unknown;
      constructor(name: string) {
        this.name = name.trim();
      }
    }
    class First {
      @IsString() name: unknown = 'first';
      @IsInt() count: unknown = 1;
    }
    class Second {
      @IsString() name: unknown = 'second';
      @IsOptional() @IsString() unset?: unknown = undefined;
    }

    expect(new (PartialType(NeedsArguments))()).toEqual({});
    expect(new (IntersectionType(First, Second))()).toEqual({ name: 'second', count: 1 });
    expect(new (IntersectionType(Second, First))()).toEqual({ name: 'first', count: 1 });
  });

  it('can be deleted, as by the whitelist, which removes those without rules', () => {
    class Draft {
      @IsString() title = 'a';
      internal = true;
    }
    const draft = new (PartialType(Draft))();

    expect(validateSync(draft, { whitelist: true })).toEqual([]);
    expect(draft).toEqual({ title: 'a' });
  });

  it('are own properties of the instance, whatever their names', () => {
    class Tricky {
      @IsOptional() note: unknown = 'n';
      constructor() {
        Object.defineProperty(this, '__proto__', { value: { polluted: true }, enumerable: true, writable: true });
      }
    }
    const Partial = PartialType(Tricky);
    const instance = new Partial();

    expect(Object.getPrototypeOf(instance)).toBe(Partial.prototype);
    expect(Object.hasOwn(instance, '__proto__')).toBe(true);
    expect((instance as { polluted?: unknown }).polluted).toBeUndefined();
    expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
  });
});

describe('the JSON Schema of the classes of mapped types', () => {
  @JSONSchema({ description: 'A user', required: ['email'] })
  class Documented {
    @JSONSchema({ description: 'The full name' }) @IsString() name: unknown;
    @IsEmail() email: unknown;
    @IsOptional() @IsString() nickname: unknown;
  }

  it('describes the properties they keep, with their @JSONSchema() annotations but not those of the class', () => {
    const Picked = PickType(Documented, ['name', 'nickname']);
    const Partial = PartialType(Documented);

    expect(targetConstructorToSchema(Picked)).toEqual({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: { name: { type: 'string', description: 'The full name' }, nickname: { type: ['string', 'null'] } },
      required: ['name'],
    });
    expect(targetConstructorToSchema(Partial).required).toBeUndefined();
    expect(Object.keys(targetConstructorToSchema(Partial).properties ?? {})).toEqual(['name', 'email', 'nickname']);
    expect(targetConstructorToSchema(OmitType(Documented, ['name'])).properties).toEqual({
      email: { type: 'string', format: 'email' },
      nickname: { type: ['string', 'null'] },
    });
    expect(Object.keys(validationMetadatasToSchemas({ classes: [Picked, Partial] }))).toEqual([
      'PickDocumented',
      'PartialDocumented',
    ]);
  });

  it('need classes of their own when a schema reaches two of one name', () => {
    class Holder {
      @IsInstance(PickType(Documented, ['name'])) first: unknown;
      @IsInstance(PickType(Documented, ['email'])) second: unknown;
    }
    class DocumentedName extends PickType(Documented, ['name']) {}
    class DocumentedEmail extends PickType(Documented, ['email']) {}
    class Named {
      @IsInstance(DocumentedName) first: unknown;
      @IsInstance(DocumentedEmail) second: unknown;
    }

    // The error about the class that a rule reaches is the cause of the error that names the rule.
    expect(() => targetConstructorToSchema(Holder)).toThrow(
      expect.objectContaining({
        message: 'The isInstance converter failed on Holder.second.',
        cause: new TypeError(
          'Two classes are named PickDocumented, and the name of a schema must be unique: rename one of them, or ' +
            'give it a static property with another name and pass that property as the schemaNameField option.',
        ),
      }),
    );
    expect(() => validationMetadatasToSchemas({ classes: [Holder] })).toThrow('Holder.second');
    expect(Object.keys(targetConstructorToSchema(Named).$defs ?? {})).toEqual(['DocumentedName', 'DocumentedEmail']);
  });

  it('leave the @JSONSchema() annotations of the properties they leave out, which a subclass may declare again', () => {
    class Renamed extends OmitType(Documented, ['name']) {
      @IsInt() name: unknown;
    }

    expect(targetConstructorToSchema(Renamed).properties?.name).toEqual({ type: 'integer' });
  });

  it('take the @JSONSchema() annotations of the last class of an intersection that has some', () => {
    class Other {
      @JSONSchema({ description: 'Another name' }) @IsString() name: unknown;
    }

    expect(targetConstructorToSchema(IntersectionType(Documented, Other)).properties?.name).toEqual({
      type: 'string',
      description: 'Another name',
    });
    expect(targetConstructorToSchema(IntersectionType(Other, Documented)).properties?.name).toEqual({
      type: 'string',
      description: 'The full name',
    });
  });
});

describe('a class made from the class of a mapped type', () => {
  it('derives again, and keeps the rules it took', () => {
    const Derived = PartialType(PickType(CreateUser, ['name', 'email']));

    expect(Derived.name).toBe('PartialPickCreateUser');
    expect(validateSync(new Derived())).toEqual([]);
    expect(failures(validateSync(Object.assign(new Derived(), { name: 'Al', password: 1 })))).toEqual([
      'name: minLength',
    ]);
  });

  it('extends it with rules of its own', () => {
    class UpdateUser extends PartialType(PickType(CreateUser, ['name'])) {
      @IsString() reason: unknown = 'typo';
    }
    const rules = getMetadataStorage().getTargetValidationMetadatas(UpdateUser, false, false);

    expect(failures(validateSync(Object.assign(new UpdateUser(), { name: 'Al', reason: 1 })))).toEqual([
      'name: minLength',
      'reason: isString',
    ]);
    expect(rules.map(rule => `${rule.propertyName}: ${rule.name ?? rule.type}`).sort()).toEqual([
      'name: isOptional',
      'name: isString',
      'name: minLength',
      'reason: isString',
    ]);
    expect(new UpdateUser()).toEqual({ reason: 'typo' });
  });
});
