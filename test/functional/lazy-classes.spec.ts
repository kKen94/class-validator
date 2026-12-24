import {
  Allow,
  IsEnum,
  IsInstance,
  IsString,
  Validate,
  ValidateBy,
  ValidateObject,
  ValidatorConstraint,
  getMetadataStorage,
  registerDecorator,
  validate,
  validateSync,
} from '../../src';
import type { AnyClass, ClassConstructor, ValidationArguments, ValidatorConstraintInterface } from '../../src';
import { targetConstructorToSchema } from '../../src/json-schema';
import { PartialType } from '../../src/mapped-types';
import { errorsOf, failuresOf, messagesOf } from '../fixtures/failures';
import { Member, Role } from '../fixtures/import-cycle/member';
import { Team, seenByTeam } from '../fixtures/import-cycle/team';

class Address {
  @Allow() street: unknown;
}

@ValidatorConstraint({ name: 'isShort' })
class IsShort implements ValidatorConstraintInterface {
  validate(value: unknown, { constraints }: ValidationArguments): boolean {
    return typeof value === 'string' && value.length <= Number(constraints[0] ?? 3);
  }

  defaultMessage(): string {
    return '$property is longer than $constraint1';
  }
}

@ValidatorConstraint({ name: 'hasDates' })
class HasDates implements ValidatorConstraintInterface {
  validate(booking: object): boolean {
    return 'start' in booking && 'end' in booking;
  }
}

class NotDecorated implements ValidatorConstraintInterface {
  validate(): boolean {
    return true;
  }
}

/** What another module of a cycle of imports exports: nothing until it runs, which each test does by hand. */
interface LateModule {
  Role: object;
  Address: AnyClass;
  IsShort: ClassConstructor<ValidatorConstraintInterface>;
}
const lateModule = (): LateModule => ({}) as LateModule;

/** The constraints of the rules of a class, which tell the rules apart. */
const constraintsOf = (cls: AnyClass): unknown[][] =>
  getMetadataStorage()
    .getTargetValidationMetadatas(cls, false, false)
    .map(rule => rule.constraints);

describe('a class or an enum given as an arrow function', () => {
  it('leaves the constraints of its rule a list like any other', () => {
    class Lazy {
      @IsEnum(() => Role) role: unknown;
    }
    class Direct {
      @IsEnum(Role) role: unknown;
    }

    expect(constraintsOf(Lazy).map(Object.entries)).toEqual(constraintsOf(Direct).map(Object.entries));
  });

  it('is read when its rule first runs, after the modules of a cycle of imports', async () => {
    expect(seenByTeam).toEqual([undefined, undefined, undefined]);
    const wrong = { name: 'taken', leader: {}, roles: [Role.User, 'boss'] };
    const right = { name: 'free', leader: new Member(), roles: [Role.User, Role.Admin] };

    expect(messagesOf(await errorsOf(() => Object.assign(new Team(), wrong)))).toEqual([
      'name taken is not free',
      'leader must be an instance of Member',
      'roles[1] must be one of the following values: admin, user',
    ]);
    expect(await errorsOf(() => Object.assign(new Team(), right))).toEqual([]);
    expect(await errorsOf(() => Object.assign(new Member(), { team: new Team() }))).toEqual([]);
  });

  it('is read once for a class or an enum, and only by a validation that its groups choose', () => {
    let calls = 0;
    const read = <T>(value: T): T => {
      calls += 1;
      return value;
    };
    class User {
      @IsEnum(() => read(Role), { groups: ['admin'] }) role: unknown = 'boss';
      @IsInstance(() => read(Address), { groups: ['admin'] }) address: unknown = {};
    }

    expect(calls).toBe(0);
    expect(validateSync(new User(), { groups: ['editor'] })).toEqual([]);
    expect(calls).toBe(0);
    for (let run = 0; run < 3; run++) {
      expect(failuresOf(validateSync(new User(), { groups: ['admin'] }))).toEqual([
        'role: isEnum',
        'address: isInstance',
      ]);
    }
    expect(calls).toBe(2);
  });

  it('gives an enum whose values are read once', () => {
    let reads = 0;
    const Level = {
      get Low(): string {
        reads += 1;
        return 'low';
      },
    };
    class Alarm {
      @IsEnum(() => Level) level: unknown = 'high';
    }

    expect(reads).toBe(0);
    expect(messagesOf(validateSync(new Alarm()))).toEqual(['level must be one of the following values: low']);
    const firstReads = reads;
    expect(failuresOf(validateSync(new Alarm()))).toEqual(['level: isEnum']);
    expect(failuresOf(validateSync(Object.assign(new Alarm(), { level: 'low' })))).toEqual([]);
    expect(reads).toBe(firstReads);
  });

  it('gives the constraints of the rule, as the class and the enum themselves do', async () => {
    class User {
      @IsEnum(() => Role) role: unknown = 'boss';
      @IsInstance(() => Address) address: unknown = {};
      @IsEnum(Role) direct: unknown = 'boss';
    }

    const errors = await errorsOf(() => new User(), { validationError: { constraintValues: true } });
    expect(errors.map(error => error.constraintValues)).toEqual([
      { isEnum: [Role, ['admin', 'user']] },
      { isInstance: [Address] },
      { isEnum: [Role, ['admin', 'user']] },
    ]);
    expect(JSON.parse(JSON.stringify(errors[0]?.constraintValues))).toEqual({
      isEnum: [{ Admin: 'admin', User: 'user' }, ['admin', 'user']],
    });
  });

  it('is told from a class, which has a prototype, also a class with static members used as an enum', async () => {
    class Color {
      static readonly Red = 'red';
      static readonly Blue = 'blue';
    }
    // The constructors that TypeScript compiles to ES5, and those of libraries, are functions rather than classes.
    const Legacy = function (): void {
      throw new Error('A constructor is never called.');
    } as unknown as AnyClass;
    class Car {
      @IsEnum(Color) color: unknown = 'green';
      @IsInstance(Legacy) engine: unknown = Object.create(Legacy.prototype as object);
    }

    expect(messagesOf(await errorsOf(() => new Car()))).toEqual([
      'color must be one of the following values: red, blue',
    ]);
    expect(await errorsOf(() => Object.assign(new Car(), { color: 'blue' }))).toEqual([]);
  });

  it('gives a constraint class to every decorator that takes one', async () => {
    const IsBrief = (max: number) => ValidateBy({ constraints: [max], validator: () => IsShort });

    class Booking {
      @Validate(() => IsShort, [2]) code: unknown = 'abc';
      @Validate(() => IsShort, { message: '$property is too long' }) name: unknown = 'abcd';
      @IsBrief(4) @IsString({ each: true }) note: unknown = 'abcde';
      place: unknown = 'abcd';
    }
    @ValidateObject(() => HasDates, { message: 'needs its dates' })
    class Stay {}
    registerDecorator({
      target: Booking,
      propertyName: 'place',
      constraints: [1],
      validator: () => IsShort,
      options: { groups: [] },
    });

    const errors = await errorsOf(() => new Booking());
    expect(failuresOf(errors)).toEqual([
      'code: isShort',
      'name: isShort',
      'note: isShort',
      'note: isArray',
      'place: isShort',
    ]);
    expect(messagesOf(errors)).toEqual([
      'code is longer than 2',
      'name is too long',
      'note is longer than 4',
      'note must be an array',
      'place is longer than 1',
    ]);
    expect(messagesOf(await errorsOf(() => new Stay()))).toEqual(['needs its dates']);
    const valid = { code: 'ab', name: 'abc', note: [], place: 'a' };
    expect(failuresOf(await errorsOf(() => Object.assign(new Booking(), valid)))).toEqual(['note: isShort']);
    expect(await errorsOf(() => Object.assign(new Stay(), { start: 1, end: 2 }))).toEqual([]);
  });

  it('throws when its rule first runs unless it gives a class with @ValidatorConstraint', async () => {
    class Unknown {
      @Validate(() => undefined as unknown as typeof IsShort) email: unknown;
    }
    class Undecorated {
      @ValidateBy({ validator: () => NotDecorated }) email: unknown;
    }
    @ValidateObject(() => NotDecorated)
    class Whole {}
    const expected = 'A class decorated with @ValidatorConstraint was expected on Unknown.email, got undefined.';
    const messages: [ClassConstructor<object>, string][] = [
      [Unknown, expected],
      [
        Undecorated,
        'NotDecorated is used as a constraint on Undecorated.email, but has no @ValidatorConstraint decorator.',
      ],
      [Whole, 'NotDecorated is used as a constraint on Whole, but has no @ValidatorConstraint decorator.'],
    ];

    for (const [cls, message] of messages) {
      expect(() => validateSync(new cls())).toThrow(new TypeError(message));
      await expect(validate(new cls())).rejects.toThrow(new TypeError(message));
    }
    expect(() => targetConstructorToSchema(Unknown)).toThrow(new TypeError(expected));
  });

  it('is read again after an error, such as one of a validation that runs while the modules load', async () => {
    const late = lateModule();
    class User {
      @IsEnum(() => late.Role) role: unknown = 'boss';
      @IsInstance(() => late.Address) address: unknown = {};
      @Validate(() => late.IsShort) name: unknown = 'abcd';
    }

    expect(() => validateSync(new User())).toThrow(
      new TypeError('A class decorated with @ValidatorConstraint was expected on User.name, got undefined.'),
    );
    late.IsShort = IsShort;
    expect(() => validateSync(new User())).toThrow('The function of @IsEnum() on User.role returned undefined');
    late.Role = Role;
    expect(() => validateSync(new User())).toThrow('The function of @IsInstance() on User.address returned undefined');
    late.Address = Address;
    expect(failuresOf(await errorsOf(() => new User()))).toEqual([
      'role: isEnum',
      'address: isInstance',
      'name: isShort',
    ]);
  });
});

describe('a lookup of rules with a class that a cycle of imports leaves unread', () => {
  it('takes it for another class, and never throws', () => {
    const late = lateModule();
    class Base {
      @Validate(() => late.IsShort, [1]) name: unknown;
    }
    class Child extends Base {
      @Validate(() => late.IsShort, [2]) override name: unknown = undefined;
    }

    expect(constraintsOf(Child)).toEqual([[2], [1]]);
    late.IsShort = NotDecorated;
    expect(constraintsOf(Child)).toEqual([[2], [1]]);
    late.IsShort = IsShort;
    // The rule of the class replaces the one of its parent, as with the class itself.
    expect(constraintsOf(Child)).toEqual([[2]]);
  });

  it('does not throw in a module whose classes are not defined yet, where reading them throws', () => {
    const readBefore = (): unknown[][] => constraintsOf(Child);
    class Child {
      @Validate(() => IsLate, [1]) name: unknown;
    }

    expect(readBefore()).toEqual([[1]]);

    @ValidatorConstraint({ name: 'isLate' })
    class IsLate extends IsShort {}
    expect(failuresOf(validateSync(Object.assign(new Child(), { name: 'ab' })))).toEqual(['name: isLate']);
  });

  it('takes it for another class among the rules of the object too', () => {
    const late = {} as { HasDates: typeof HasDates };
    const rulesOf = (cls: AnyClass): number =>
      getMetadataStorage().getTargetObjectValidationMetadatas(cls, false, false).length;
    @ValidateObject(() => late.HasDates)
    class Base {}
    @ValidateObject(() => late.HasDates)
    class Child extends Base {}

    expect(rulesOf(Child)).toBe(2);
    late.HasDates = HasDates;
    expect(rulesOf(Child)).toBe(1);
  });

  it('lets a mapped type copy the rules, which its class reads when it is validated', async () => {
    const late = lateModule();
    class User {
      @IsEnum(() => late.Role) role: unknown;
      @IsInstance(() => late.Address) address: unknown;
      @Validate(() => late.IsShort, [2]) name: unknown;
    }
    class UpdateUser extends PartialType(User) {}
    Object.assign(late, { Role, Address, IsShort });

    const wrong = { role: 'boss', address: {}, name: 'abc' };
    expect(messagesOf(await errorsOf(() => Object.assign(new UpdateUser(), wrong)))).toEqual([
      'role must be one of the following values: admin, user',
      'address must be an instance of Address',
      'name is longer than 2',
    ]);
    expect(await errorsOf(() => new UpdateUser())).toEqual([]);
    for (const constraints of constraintsOf(User)) expect(constraintsOf(UpdateUser)).toContain(constraints);
  });
});

describe('the schema of a class or an enum given as an arrow function', () => {
  it('is that of the class or the enum itself', () => {
    const late = lateModule();
    class User {
      @IsEnum(() => late.Role) role: unknown;
      @IsInstance(() => late.Address) address: unknown;
      @Validate(() => late.IsShort, [2]) name: unknown;
    }
    Object.assign(late, { Role, Address, IsShort });

    const { properties } = targetConstructorToSchema(User, {
      additionalConverters: { isShort: rule => ({ type: 'string', maxLength: rule.constraints[0] as number }) },
    });
    expect(properties).toEqual({
      role: { type: 'string', enum: ['admin', 'user'] },
      address: { $ref: '#/$defs/Address' },
      name: { type: 'string', maxLength: 2 },
    });
  });
});
