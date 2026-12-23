import {
  AllowIf,
  AnyOf,
  IsArray,
  IsInt,
  IsString,
  IsTuple,
  Validate,
  ValidateEach,
  ValidationDepthExceededError,
  ValidationError,
  ValidationFailedError,
  validateSync,
} from '../../src';
import type { ValidatorConstraintInterface } from '../../src';
import { targetConstructorToSchema } from '../../src/json-schema';
import { PickType } from '../../src/mapped-types';
import { errorsOf, failuresOf } from '../fixtures/failures';

// An application can load both builds of the package, such as an ESM application whose framework requires the
// CommonJS one. Each build has its own classes: the errors that one build makes must pass instanceof with the classes
// of the other. A second copy of the modules stands for the other build.
async function otherBuild(): Promise<{
  OtherValidationError: typeof ValidationError;
  OtherValidationFailedError: typeof ValidationFailedError;
  OtherValidationDepthExceededError: typeof ValidationDepthExceededError;
}> {
  let other: Awaited<ReturnType<typeof otherBuild>> | undefined;
  await jest.isolateModulesAsync(async () => {
    const { ValidationError: OtherValidationError } = await import('../../src/validation/validation-error');
    const { ValidationFailedError: OtherValidationFailedError } =
      await import('../../src/validation/validation-failed-error');
    const { ValidationDepthExceededError: OtherValidationDepthExceededError } =
      await import('../../src/validation/validation-depth-exceeded-error');
    other = { OtherValidationError, OtherValidationFailedError, OtherValidationDepthExceededError };
  });
  if (other === undefined) throw new Error('The second copy of the modules did not load.');
  return other;
}

describe('the errors of another build', () => {
  it('pass instanceof with the classes of this build', async () => {
    const { OtherValidationError, OtherValidationFailedError, OtherValidationDepthExceededError } = await otherBuild();
    const error = new OtherValidationError();
    const failure = new OtherValidationFailedError([error]);
    const tooDeep = new OtherValidationDepthExceededError(64);

    expect(OtherValidationError).not.toBe(ValidationError);
    expect(error).toBeInstanceOf(ValidationError);
    expect(failure).toBeInstanceOf(ValidationFailedError);
    expect(new ValidationError()).toBeInstanceOf(OtherValidationError);
    expect(failure).toBeInstanceOf(AggregateError);
    expect(OtherValidationDepthExceededError).not.toBe(ValidationDepthExceededError);
    expect(tooDeep).toBeInstanceOf(ValidationDepthExceededError);
    expect(new ValidationDepthExceededError(64)).toBeInstanceOf(OtherValidationDepthExceededError);
    expect(tooDeep).toBeInstanceOf(RangeError);
  });

  it('pass instanceof with the class they are an instance of, and no other', async () => {
    const { OtherValidationError, OtherValidationFailedError, OtherValidationDepthExceededError } = await otherBuild();
    class DetailedError extends ValidationError {}

    expect(new OtherValidationError()).not.toBeInstanceOf(ValidationFailedError);
    expect(new OtherValidationFailedError([])).not.toBeInstanceOf(ValidationError);
    expect(new OtherValidationDepthExceededError(64)).not.toBeInstanceOf(ValidationFailedError);
    expect(new RangeError('deep')).not.toBeInstanceOf(ValidationDepthExceededError);
    expect(new OtherValidationError()).not.toBeInstanceOf(DetailedError);
    expect(new ValidationError()).not.toBeInstanceOf(DetailedError);
    expect(new DetailedError()).toBeInstanceOf(OtherValidationError);
    expect({}).not.toBeInstanceOf(ValidationError);
    expect(null).not.toBeInstanceOf(ValidationError);
  });

  it('keep the name of a depth error on its prototype, and the limit as its only own property', () => {
    const error = new ValidationDepthExceededError(8);

    expect(error.name).toBe('ValidationDepthExceededError');
    expect(Object.keys(error)).toEqual(['maxDepth']);
    expect(error.message).toBe('The value is nested more than 8 levels deep, the limit of the maxDepth option.');
  });
});

describe('the rules of another build', () => {
  const theirs = {} as typeof import('../../src');

  beforeAll(async () => {
    await jest.isolateModulesAsync(async () => {
      Object.assign(theirs, await import('../../src'));
    });
  });

  it('are those of this build, on a class that both decorate', async () => {
    class Line {
      @IsString() code: unknown = 1;
    }
    class Base {
      @theirs.IsOptional() @IsString() inherited: unknown;
    }
    class Order extends Base {
      @theirs.IsInt() override inherited: unknown = undefined;
      @theirs.IsOptional({ each: true }) @IsString({ each: true }) tags: unknown = ['a', null, 1];
      @theirs.IsInt({ each: 'record' }) votes: unknown = { ada: 'x' };
      @IsInt({ each: true }) @theirs.IsArray() counts: unknown = 'x';
      @theirs.ValidateNested({ each: true, whitelist: false }) lines = [Object.assign(new Line(), { extra: 1 })];
      @theirs.AllowIf(() => false) @IsString() secret: unknown = 1;
      @AllowIf(() => false) @theirs.IsString() hidden: unknown = 1;
      @theirs.ValidateNested() missing: unknown;
    }
    const options = { whitelist: true, forbidNonWhitelisted: true };
    const expected = [
      'secret: whitelistValidation',
      'hidden: whitelistValidation',
      'inherited: isString',
      'inherited: isInt',
      'tags.2: isString',
      'votes.ada: isInt',
      'counts: isArray',
      'lines.0.code: isString',
      'missing: nestedValidation',
    ];

    expect(theirs.IsString).not.toBe(IsString);
    const errors = await errorsOf(() => new Order(), options);
    expect(failuresOf(errors).sort()).toEqual([...expected].sort());
    const other = theirs.validateSync(new Order(), options);
    expect(other).toEqual(errors);
    expect(await theirs.validate(new Order(), options)).toEqual(errors);
    expect(other[0]).toBeInstanceOf(ValidationError);
  });

  it('are read inside the rules made of others, whichever build made either', async () => {
    class Line {
      @IsString() code: unknown = 1;
    }
    class Order {
      @AnyOf([theirs.IsInt(), [theirs.IsOptional(), theirs.IsString()]]) mine: unknown = true;
      @theirs.AnyOf([IsInt(), IsArray(), theirs.IsString()]) other: unknown = true;
      @theirs.AnyOf([IsInt(), theirs.ValidateNested()]) line: unknown = new Line();
      @IsTuple([theirs.IsString(), theirs.IsInt()]) pair: unknown = ['a', 'b'];
      @theirs.IsTuple([IsString()], { each: true }) pairs: unknown = [['a'], [1]];
      @ValidateEach([theirs.IsString(), theirs.IsArray({ each: true })]) words: unknown = ['a'];
    }
    const errors = await errorsOf(() => new Order());

    expect(failuresOf(errors)).toEqual([
      'mine: anyOf',
      'other: anyOf',
      'line.code: isString',
      'pair.1: isInt',
      'pairs.1.0: isString',
      'words.0: isArray',
    ]);
    expect(theirs.validateSync(new Order())).toEqual(errors);
    expect(await theirs.validate(new Order())).toEqual(errors);
    expect(targetConstructorToSchema(Order).properties).toMatchObject({
      mine: { anyOf: [{ type: 'integer' }, { type: ['string', 'null'] }] },
      pair: { prefixItems: [{ type: 'string' }, { type: 'integer' }] },
    });
  });

  it('give this build the classes and the enums that their decorators got as arrow functions', async () => {
    const Role = { Admin: 'admin', User: 'user' };
    class Address {}
    @theirs.ValidatorConstraint({ name: 'isShort' })
    class IsShort implements ValidatorConstraintInterface {
      validate(value: unknown): boolean {
        return typeof value === 'string' && value.length < 4;
      }
    }
    class User {
      @theirs.IsEnum(() => Role) role: unknown = 'boss';
      @theirs.IsInstance(() => Address) address: unknown = {};
      @theirs.Validate(() => IsShort) name: unknown = 'abcd';
      @Validate(() => IsShort) nick: unknown = 'abcd';
    }

    const errors = await errorsOf(() => new User());
    expect(failuresOf(errors)).toEqual(['role: isEnum', 'address: isInstance', 'name: isShort', 'nick: isShort']);
    expect(theirs.validateSync(new User())).toEqual(errors);
    expect(failuresOf(validateSync(new (PickType(User, ['role', 'name']))()))).toEqual([
      'role: isEnum',
      'name: isShort',
    ]);
    expect(targetConstructorToSchema(User).properties?.role).toEqual({ type: 'string', enum: ['admin', 'user'] });
  });
});

describe('the classes of the mapped types of another build', () => {
  it('are validated by this build, as the classes of this build are by the other', async () => {
    let other: { OtherPickType: typeof PickType; otherValidateSync: typeof validateSync } | undefined;
    await jest.isolateModulesAsync(async () => {
      const { PickType: OtherPickType } = await import('../../src/mapped-types');
      const { validateSync: otherValidateSync } = await import('../../src');
      other = { OtherPickType, otherValidateSync };
    });
    if (other === undefined) throw new Error('The second copy of the modules did not load.');
    const { OtherPickType, otherValidateSync } = other;
    class User {
      @IsString() name: unknown = 1;
      @IsInt() age: unknown = 'x';
    }
    const Theirs = OtherPickType(User, ['name']);
    const Mine = PickType(User, ['age']);

    expect(OtherPickType).not.toBe(PickType);
    expect(validateSync(new Theirs()).map(error => error.property)).toEqual(['name']);
    expect(otherValidateSync(new Mine()).map(error => error.property)).toEqual(['age']);
  });
});
