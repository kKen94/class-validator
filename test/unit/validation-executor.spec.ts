import { ValidationError } from '../../src';
import { stripEmptyErrors } from '../../src/validation/validation-executor';

function error(
  property: string,
  constraints: Record<string, string>,
  children: ValidationError[] = []
): ValidationError {
  return Object.assign(new ValidationError(), { property, constraints, children });
}

describe('stripEmptyErrors', () => {
  it('keeps the failed errors, and drops the empty constraints of those whose nested values failed', () => {
    const failed = error('title', { isString: 'title must be a string' });
    const nested = error('author', {}, [error('name', { minLength: 'too short' }), error('email', {})]);

    expect(stripEmptyErrors([failed, error('views', {}), nested])).toEqual([failed, nested]);
    expect(nested).not.toHaveProperty('constraints');
    expect(nested.children).toEqual([error('name', { minLength: 'too short' })]);
  });

  it('leaves alone the errors it drops', () => {
    // Every property that passes leaves such an error: deleting a key of each one, only to drop it, made validation a
    // third slower.
    const passed = error('views', {});

    stripEmptyErrors([passed]);

    expect(passed).toEqual(error('views', {}));
  });
});
