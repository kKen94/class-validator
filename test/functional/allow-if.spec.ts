import {
  ALLOW_IF,
  AllowIf,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  ValidateIf,
  ValidateNested,
  ValidatePromise,
  getMetadataStorage,
  validate,
  validateSync,
} from '../../src';
import type { ValidationArguments } from '../../src';
import { targetConstructorToSchema } from '../../src/json-schema';
import { errorsOf, failuresOf, messagesOf } from '../fixtures/failures';

class Account {
  @IsIn(['user', 'admin']) role: unknown;

  @AllowIf((account: Account) => account.role === 'admin')
  @IsArray()
  @IsString({ each: true })
  permissions?: unknown;

  constructor(role: unknown, permissions?: unknown) {
    this.role = role;
    this.permissions = permissions;
  }
}

const strict = { whitelist: true, forbidNonWhitelisted: true };

describe('@AllowIf()', () => {
  it('removes a property that is not allowed, with the whitelist, and never runs its rules', async () => {
    for (const run of [validateSync, validate]) {
      const account = new Account('user', { anything: true });

      expect(await run(account, { whitelist: true })).toEqual([]);
      expect(Object.keys(account)).toEqual(['role']);
    }
  });

  it('reports it as an unknown property with forbidNonWhitelisted, and leaves it there', async () => {
    const make = (): Account => new Account('user', { anything: true });
    const errors = await errorsOf(make, strict);

    expect(failuresOf(errors)).toEqual(['permissions: whitelistValidation']);
    expect(messagesOf(errors)).toEqual(['property permissions should not exist']);
    const account = make();
    validateSync(account, strict);
    expect(account.permissions).toEqual({ anything: true });
  });

  it('runs the rules of a property that is allowed, which is then required unless @IsOptional() is there too', async () => {
    class Invitation {
      @AllowIf(() => true) @IsOptional() @IsString() note: unknown;
    }

    expect(await errorsOf(() => new Account('admin', ['read']), strict)).toEqual([]);
    expect(failuresOf(await errorsOf(() => new Account('admin', ['read', 1]), strict))).toEqual([
      'permissions.1: isString',
    ]);
    expect(failuresOf(await errorsOf(() => new Account('admin'), strict))).toEqual(['permissions: isArray']);
    expect(await errorsOf(() => new Invitation(), strict)).toEqual([]);
  });

  it('never reports a value that is undefined, whose key a class with fields holds anyway', async () => {
    const account = new Account('user');

    expect(Object.keys(account)).toEqual(['role', 'permissions']);
    expect(await errorsOf(() => new Account('user'), strict)).toEqual([]);
    expect(failuresOf(await errorsOf(() => new Account('user', null), strict))).toEqual([
      'permissions: whitelistValidation',
    ]);
  });

  it('skips the rules as @ValidateIf() does without the whitelist, and the property stays', async () => {
    const account = new Account('user', { anything: true });

    expect(validateSync(account)).toEqual([]);
    expect(await validate(account)).toEqual([]);
    expect(account.permissions).toEqual({ anything: true });
    expect(failuresOf(validateSync(new Account('admin', { anything: true })))).toEqual(['permissions: isArray']);
  });

  it('is asked before anything is removed, whatever the order of the properties', () => {
    class Form {
      @AllowIf((form: Form) => form.second === undefined) @IsString() first: unknown = 'a';
      @AllowIf((form: Form) => form.first === undefined) @IsString() second: unknown = 'b';
      @AllowIf((form: Form & { kind?: string }) => form.kind === 'open') @IsInt() third: unknown = 'c';
    }
    // The kind is an unknown property, which goes: the third property was allowed by then, and its rules still run.
    const form = Object.assign(new Form(), { kind: 'open' });

    expect(failuresOf(validateSync(form, { whitelist: true }))).toEqual(['third: isInt']);
    expect(Object.keys(form)).toEqual(['third']);
  });

  it('is asked once for each property, with the arguments of a rule', () => {
    const received: ValidationArguments[] = [];
    class Form {
      @AllowIf((_form, _value, args) => {
        received.push(args);
        return true;
      })
      @IsString()
      note: unknown = 'a';
    }
    const form = new Form();
    validateSync(form, { whitelist: true, context: 'request 1' });

    expect(received).toEqual([
      {
        targetName: 'Form',
        object: form,
        property: 'note',
        key: undefined,
        value: 'a',
        constraints: [expect.any(Function)],
        root: form,
        context: 'request 1',
      },
    ]);
  });

  it('adds up: every one must allow the property, and @ValidateIf() next to it skips the rules only', async () => {
    class Form {
      @AllowIf(() => true) @AllowIf(() => false) both: unknown = 1;
      @AllowIf(() => true) @ValidateIf(() => false) @IsString() skipped: unknown = 1;
      @AllowIf(() => false) @ValidateIf(() => true) @IsString() refused: unknown = 1;
    }
    const form = new Form();

    expect(failuresOf(await errorsOf(() => new Form(), strict))).toEqual([
      'both: whitelistValidation',
      'refused: whitelistValidation',
    ]);
    expect(validateSync(form, { whitelist: true })).toEqual([]);
    expect(form).toEqual({ skipped: 1 });
  });

  it('removes nothing from an object of @ValidateNested({ whitelist: false }), and still skips the rules', () => {
    class Holder {
      @ValidateNested({ whitelist: false }) account = new Account('user', { anything: true });
    }
    const holder = new Holder();

    expect(validateSync(holder, { whitelist: true })).toEqual([]);
    expect(validateSync(holder, strict)).toEqual([]);
    expect(holder.account.permissions).toEqual({ anything: true });
  });

  it('holds in nested objects and in the items of a collection', async () => {
    class Team {
      @ValidateNested({ each: true }) accounts = [new Account('user', []), new Account('admin', [])];
    }

    expect(failuresOf(await errorsOf(() => new Team(), strict))).toEqual([
      'accounts.0.permissions: whitelistValidation',
    ]);
  });

  it('applies to the groups of its options', async () => {
    class Form {
      @AllowIf(() => false, { groups: ['public'] }) @IsString({ always: true }) secret: unknown = 'a';
      @AllowIf(() => false, { groups: ['public'], always: true }) @IsString({ always: true }) hidden: unknown = 'a';
    }

    expect(failuresOf(await errorsOf(() => new Form(), { ...strict, groups: ['public'] }))).toEqual([
      'secret: whitelistValidation',
      'hidden: whitelistValidation',
    ]);
    expect(failuresOf(await errorsOf(() => new Form(), { ...strict, groups: ['internal'] }))).toEqual([
      'hidden: whitelistValidation',
    ]);
  });

  it('takes the value of an accessor of the class away through its setter', () => {
    class Form {
      #secret: unknown = 'a';

      @AllowIf(() => false)
      @IsString()
      get secret(): unknown {
        return this.#secret;
      }

      set secret(value: unknown) {
        this.#secret = value;
      }
    }
    const form = new Form();

    expect(validateSync(form, { whitelist: true })).toEqual([]);
    expect(form.secret).toBeUndefined();
  });

  it('keeps a frozen object from passing with a property that is not allowed', () => {
    const account = Object.freeze(new Account('user', ['read']));

    expect(() => validateSync(account, { whitelist: true })).toThrow(TypeError);
  });

  it('refuses the promise of a property as any other value', async () => {
    class Later {
      @AllowIf(() => false) @ValidatePromise() @IsString() note: unknown = Promise.resolve(1);
    }
    const later = new Later();

    expect(await validate(later, { whitelist: true })).toEqual([]);
    expect(later).toEqual({});
  });

  it('is a condition with a name of its own, and has no each', () => {
    const [rule] = getMetadataStorage()
      .getTargetValidationMetadatas(Account, false, false)
      .filter(metadata => metadata.name === ALLOW_IF);

    expect(ALLOW_IF).toBe('allowIf');
    expect(rule).toMatchObject({ type: 'conditionalValidation', propertyName: 'permissions', each: false });
  });

  it('refuses the property whatever else JavaScript gives it as options', () => {
    class Member {
      @AllowIf(() => false, { each: true, message: 'x' } as object)
      @IsString({ each: true })
      permissions: unknown = ['delete'];
    }

    expect(failuresOf(validateSync(new Member(), strict))).toEqual(['permissions: whitelistValidation']);
  });

  it('leaves the property out of the required ones of the schema', () => {
    expect(targetConstructorToSchema(Account)).toMatchObject({
      type: 'object',
      properties: {
        role: { enum: ['user', 'admin'], type: 'string' },
        permissions: { type: 'array', items: { type: 'string' } },
      },
      required: ['role'],
    });
  });
});
