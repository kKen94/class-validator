import type { ValidationError } from './validation-error.js';
import { ValidationExecutor, stripEmptyErrors } from './validation-executor.js';
import { ValidationFailedError } from './validation-failed-error.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';

/**
 * Validates an object against the rules of its class and of its ancestors, and of the values nested in it. An error
 * thrown by a validator rejects the promise, once the async validators already started have settled.
 */
export async function validate(object: object, validatorOptions?: ValidatorOptions): Promise<ValidationError[]> {
  const executor = new ValidationExecutor(validatorOptions, false);
  let errors: ValidationError[];
  try {
    errors = executor.execute(object);
  } catch (error) {
    // No validator of this validation may run on after it rejects; the error thrown first is the one reported.
    await executor.settled().catch(() => undefined);
    throw error;
  }
  await executor.settled();
  return stripEmptyErrors(errors);
}

/**
 * Validates an object as validate does, and rejects with a ValidationFailedError that carries the errors, if any.
 */
export async function validateOrReject(object: object, validatorOptions?: ValidatorOptions): Promise<void> {
  const errors = await validate(object, validatorOptions);
  if (errors.length > 0) throw new ValidationFailedError(errors);
}

/**
 * Validates an object as validate does, without waiting for promises. It skips the validators declared async and the
 * values of `@ValidatePromise` properties, and throws for a validator that returns a promise without being declared
 * async.
 */
export function validateSync(object: object, validatorOptions?: ValidatorOptions): ValidationError[] {
  return stripEmptyErrors(new ValidationExecutor(validatorOptions, true).execute(object));
}
