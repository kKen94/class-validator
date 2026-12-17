import { isSharedInstance, nameSharedClass } from '../utils/shared-class.util.js';
import type { ValidationError } from './validation-error.js';

/**
 * The rejection of validateOrReject. As an Error it has a stack and passes `instanceof Error`; its errors are those
 * that validate would have returned.
 */
export class ValidationFailedError extends AggregateError {
  // The prototype carries the name, so that it shows in stacks and logs without becoming an own, serialized property.
  static {
    this.prototype.name = 'ValidationFailedError';
    nameSharedClass(this, 'ValidationFailedError');
  }

  /**
   * Also recognizes the rejections of the other build of the library: an application may load both the ESM and the
   * CommonJS build, and catch with the class of one what the other rejected with.
   */
  static override [Symbol.hasInstance](value: unknown): boolean {
    return isSharedInstance(this, ValidationFailedError, 'ValidationFailedError', value);
  }

  // declare keeps the errors that AggregateError sets: a field would reset them after super().
  /**
   * The errors of the validation, one for each property or object that failed, as `validate` returns them.
   */
  declare errors: ValidationError[];

  constructor(errors: ValidationError[]) {
    super(errors, `Validation failed with ${String(errors.length)} ${errors.length === 1 ? 'error' : 'errors'}`);
  }
}
