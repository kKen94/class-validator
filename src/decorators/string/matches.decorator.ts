import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { matchesPattern, patternDecorator } from '../../utils/pattern.util.js';

/**
 * The name of the rule of `@Matches()`: the key of its failures in `ValidationError.constraints`.
 */
export const MATCHES = 'matches';

/**
 * Checks if string matches the pattern. Either matches('foo', /foo/i) or matches('foo', 'foo', 'i'); a string pattern
 * is compiled on each call, so the decorator compiles it once instead.
 * If given value is not a string, then it returns false.
 */
export function matches(value: unknown, pattern: RegExp): boolean;
export function matches(value: unknown, pattern: string, modifiers?: string): boolean;
export function matches(value: unknown, pattern: RegExp | string, modifiers?: string): boolean {
  return typeof value === 'string' && matchesPattern(value, pattern, modifiers);
}

/**
 * Checks if string matches the pattern: Matches(/foo/i) or Matches('foo', 'i').
 * If given value is not a string, then it returns false.
 */
export function Matches(pattern: RegExp, validationOptions?: ValidationOptions): MemberDecorator;
export function Matches(pattern: string, modifiers?: string, validationOptions?: ValidationOptions): MemberDecorator;
export function Matches(
  pattern: RegExp | string,
  modifiersOrOptions?: string | ValidationOptions,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  const defaultMessage = '$property must match $constraint1 regular expression';
  return patternDecorator(
    { decorator: '@Matches()', name: MATCHES, matching: true, defaultMessage },
    pattern,
    modifiersOrOptions,
    validationOptions,
  );
}
