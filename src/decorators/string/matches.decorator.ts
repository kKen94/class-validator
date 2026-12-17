import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@Matches()`: the key of its failures in `ValidationError.constraints`.
 */
export const MATCHES = 'matches';

/**
 * test() on a global or sticky expression starts at its lastIndex and moves it: starting at 0 each time keeps one
 * check from depending on the ones before it.
 */
function test(regex: RegExp, value: string): boolean {
  if (regex.global || regex.sticky) regex.lastIndex = 0;
  return regex.test(value);
}

/**
 * Checks if string matches the pattern. Either matches('foo', /foo/i) or matches('foo', 'foo', 'i'); a string pattern
 * is compiled on each call, so the decorator compiles it once instead.
 * If given value is not a string, then it returns false.
 */
export function matches(value: unknown, pattern: RegExp): boolean;
export function matches(value: unknown, pattern: string, modifiers?: string): boolean;
export function matches(value: unknown, pattern: RegExp | string, modifiers?: string): boolean {
  if (typeof value !== 'string') return false;
  return test(typeof pattern === 'string' ? new RegExp(pattern, modifiers) : pattern, value);
}

/**
 * Checks if string matches the pattern: Matches(/foo/i) or Matches('foo', 'i').
 * If given value is not a string, then it returns false.
 */
export function Matches(pattern: RegExp, validationOptions?: ValidationOptions): MemberDecorator;
export function Matches(pattern: string, modifiers?: string, validationOptions?: ValidationOptions): MemberDecorator;
export function Matches(
  pattern: RegExp | string,
  modifiersOrAnnotationOptions?: string | ValidationOptions,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  let modifiers: string | undefined;
  if (modifiersOrAnnotationOptions && modifiersOrAnnotationOptions instanceof Object && !validationOptions) {
    validationOptions = modifiersOrAnnotationOptions;
  } else {
    modifiers = modifiersOrAnnotationOptions as string;
  }
  // Compiled when the class is defined, so that an invalid pattern fails there, and once rather than on each check.
  const regex = typeof pattern === 'string' ? new RegExp(pattern, modifiers) : pattern;

  return namedValidateBy(
    '@Matches()',
    {
      name: MATCHES,
      constraints: [pattern, modifiers],
      validator: {
        validate: (value): boolean => typeof value === 'string' && test(regex, value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must match $constraint1 regular expression',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
