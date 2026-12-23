import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { matchesPattern, patternDecorator } from '../../utils/pattern.util.js';

/**
 * The name of the rule of `@NotMatches()`: the key of its failures in `ValidationError.constraints`.
 */
export const NOT_MATCHES = 'notMatches';

/**
 * Checks if the value is a string that does not match the pattern. Either notMatches('bar', /foo/i) or
 * notMatches('bar', 'foo', 'i'); a string pattern is compiled on each call, so the decorator compiles it once instead.
 * If given value is not a string, then it returns false.
 */
export function notMatches(value: unknown, pattern: RegExp): boolean;
export function notMatches(value: unknown, pattern: string, modifiers?: string): boolean;
export function notMatches(value: unknown, pattern: RegExp | string, modifiers?: string): boolean {
  return typeof value === 'string' && !matchesPattern(value, pattern, modifiers);
}

/**
 * Checks if the value is a string that does not match the pattern: NotMatches(/foo/i) or NotMatches('foo', 'i').
 * If given value is not a string, then it returns false.
 */
export function NotMatches(pattern: RegExp, validationOptions?: ValidationOptions): MemberDecorator;
export function NotMatches(pattern: string, modifiers?: string, validationOptions?: ValidationOptions): MemberDecorator;
export function NotMatches(
  pattern: RegExp | string,
  modifiersOrOptions?: string | ValidationOptions,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  const defaultMessage = '$property must not match $constraint1 regular expression';
  return patternDecorator(
    { decorator: '@NotMatches()', name: NOT_MATCHES, matching: false, defaultMessage },
    pattern,
    modifiersOrOptions,
    validationOptions,
  );
}
