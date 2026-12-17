import { isSharedInstance, nameSharedClass } from '../utils/shared-class.util.js';

/**
 * The error that validation throws, or rejects with, when it would walk a value nested deeper than its `maxDepth`
 * option allows, 64 levels by default. Each object whose properties it validates, and each array, `Set` and `Map`
 * whose items it validates, is a level, the object given to it included.
 *
 * It extends `RangeError`, the class of the stack overflow that the limit prevents. Its message names the limit and
 * nothing of the value, so a server can send it to the client that sent the value.
 */
export class ValidationDepthExceededError extends RangeError {
  // The prototype carries the name, so that it shows in stacks and logs without becoming an own, serialized property.
  static {
    this.prototype.name = 'ValidationDepthExceededError';
    nameSharedClass(this, 'ValidationDepthExceededError');
  }

  /**
   * Also recognizes the errors of the other build of the library: an application may load both the ESM and the
   * CommonJS build, and catch with the class of one what the other threw.
   */
  static override [Symbol.hasInstance](value: unknown): boolean {
    return isSharedInstance(this, ValidationDepthExceededError, 'ValidationDepthExceededError', value);
  }

  /**
   * The limit that the value went past: the `maxDepth` option of the validation.
   */
  readonly maxDepth: number;

  /**
   * @param maxDepth - The `maxDepth` option of the validation.
   */
  constructor(maxDepth: number) {
    super(`The value is nested more than ${String(maxDepth)} levels deep, the limit of the maxDepth option.`);
    this.maxDepth = maxDepth;
  }
}
