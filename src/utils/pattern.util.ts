import type { MemberDecorator } from '../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../interfaces/validation-options.interface.js';
import { namedValidateBy } from './decorator.util.js';

/**
 * Whether a text matches a regular expression, given as it is or as its source and its flags. test() on a global or
 * sticky expression starts at its lastIndex and moves it: starting at 0 each time keeps one check from depending on the
 * ones before it.
 */
export function matchesPattern(text: string, pattern: RegExp | string, modifiers?: string): boolean {
  const regex = typeof pattern === 'string' ? new RegExp(pattern, modifiers) : pattern;
  if (regex.global || regex.sticky) regex.lastIndex = 0;
  return regex.test(text);
}

/** What the rules of `@Matches()` and `@NotMatches()` differ by. */
export interface PatternRule {
  /** The decorator as its errors name it. */
  readonly decorator: string;
  readonly name: string;
  /** Whether a valid value matches the pattern, or must not match it. */
  readonly matching: boolean;
  readonly defaultMessage: string;
}

/**
 * The decorator of a rule about a regular expression, which takes an expression, or its source and its flags, and then
 * the validation options.
 */
export function patternDecorator(
  { decorator, name, matching, defaultMessage }: PatternRule,
  pattern: RegExp | string,
  modifiersOrOptions: string | ValidationOptions | undefined,
  validationOptions: ValidationOptions | undefined,
): MemberDecorator {
  const [modifiers, options] =
    typeof modifiersOrOptions === 'object' ? [undefined, modifiersOrOptions] : [modifiersOrOptions, validationOptions];
  // Compiled when the class is defined, so that an invalid pattern fails there, and once rather than on each check.
  const regex = typeof pattern === 'string' ? new RegExp(pattern, modifiers) : pattern;
  return namedValidateBy(
    decorator,
    {
      name,
      constraints: [pattern, modifiers],
      validator: {
        validate: (value): boolean => typeof value === 'string' && matchesPattern(value, regex) === matching,
        defaultMessage: () => defaultMessage,
      },
    },
    options,
  );
}
