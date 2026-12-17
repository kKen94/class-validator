import {
  IsInt,
  IsString,
  ValidationDepthExceededError,
  ValidationError,
  ValidationFailedError,
  validateSync,
} from '../../src';
import { PickType } from '../../src/mapped-types';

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
