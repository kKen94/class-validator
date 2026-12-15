import { ValidationError, ValidationFailedError } from '../../src';

// An application can load both builds of the package, such as an ESM application whose framework requires the
// CommonJS one. Each build has its own classes: the errors that one build makes must pass instanceof with the classes
// of the other. A second copy of the modules stands for the other build.
async function otherBuild(): Promise<{
  OtherValidationError: typeof ValidationError;
  OtherValidationFailedError: typeof ValidationFailedError;
}> {
  let other: Awaited<ReturnType<typeof otherBuild>> | undefined;
  await jest.isolateModulesAsync(async () => {
    const { ValidationError: OtherValidationError } = await import('../../src/validation/validation-error');
    const { ValidationFailedError: OtherValidationFailedError } =
      await import('../../src/validation/validation-failed-error');
    other = { OtherValidationError, OtherValidationFailedError };
  });
  if (other === undefined) throw new Error('The second copy of the modules did not load.');
  return other;
}

describe('the errors of another build', () => {
  it('pass instanceof with the classes of this build', async () => {
    const { OtherValidationError, OtherValidationFailedError } = await otherBuild();
    const error = new OtherValidationError();
    const failure = new OtherValidationFailedError([error]);

    expect(OtherValidationError).not.toBe(ValidationError);
    expect(error).toBeInstanceOf(ValidationError);
    expect(failure).toBeInstanceOf(ValidationFailedError);
    expect(new ValidationError()).toBeInstanceOf(OtherValidationError);
    expect(failure).toBeInstanceOf(AggregateError);
  });

  it('pass instanceof with the class they are an instance of, and no other', async () => {
    const { OtherValidationError, OtherValidationFailedError } = await otherBuild();
    class DetailedError extends ValidationError {}

    expect(new OtherValidationError()).not.toBeInstanceOf(ValidationFailedError);
    expect(new OtherValidationFailedError([])).not.toBeInstanceOf(ValidationError);
    expect(new OtherValidationError()).not.toBeInstanceOf(DetailedError);
    expect(new ValidationError()).not.toBeInstanceOf(DetailedError);
    expect(new DetailedError()).toBeInstanceOf(OtherValidationError);
    expect({}).not.toBeInstanceOf(ValidationError);
    expect(null).not.toBeInstanceOf(ValidationError);
  });
});
