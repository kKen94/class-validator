import { Contains } from '../../src/decorator/decorators';
import { ValidationError, ValidationFailedError, validateOrReject } from '../../src';

class MyClass {
  @Contains('hello', {
    message: '$value is not valid. Your string must contain a hello word',
  })
  someProperty: string;
}

describe('validateOrReject()', () => {
  let model: MyClass;

  beforeEach(() => {
    model = new MyClass();
  });

  it('should resolve promise when no error', () => {
    expect.assertions(1);
    model.someProperty = 'hello world';
    return validateOrReject(model).then(args => {
      expect(args).toBeUndefined();
    });
  });

  it('should reject promise on error', async () => {
    model.someProperty = 'hell no world';
    await expect(validateOrReject(model)).rejects.toMatchObject({
      errors: [{ constraints: { contains: 'hell no world is not valid. Your string must contain a hello word' } }],
    });
  });

  it('rejects with an Error that carries the errors of the validation', async () => {
    model.someProperty = 'hell no world';

    const error: unknown = await validateOrReject(model).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ValidationFailedError);
    expect(error).toBeInstanceOf(AggregateError);
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({ name: 'ValidationFailedError', message: 'Validation failed with 1 error' });
    expect((error as ValidationFailedError).errors).toEqual([expect.any(ValidationError)]);
    expect((error as ValidationFailedError).stack).toMatch(/^ValidationFailedError: Validation failed with 1 error\n/);
  });

  it('counts the errors in the message, and keeps the name off the serialized error', () => {
    const error = new ValidationFailedError([new ValidationError(), new ValidationError()]);

    expect(error.message).toBe('Validation failed with 2 errors');
    expect(Object.keys(error)).toEqual([]);
  });
});
