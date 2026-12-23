import type { ValidationArguments } from '../interfaces/validation-arguments.interface.js';
import { isNumeric } from './numeric.util.js';
import { escapeControlCharacters } from './printable-text.util.js';

/**
 * Convert the constraint to a string to be shown in an error. A date is written in ISO 8601, in UTC: the message then
 * reads the same whatever the time zone of the server. An empty string is written as `""`.
 */
export function constraintToString(constraint: unknown): string {
  if (Array.isArray(constraint)) {
    // Each item as a constraint of its own: join alone would write dates in the time zone of the server, and throw on
    // symbols.
    return (constraint as unknown[]).map(constraintToString).join(', ');
  }

  // Unquoted, it would leave a hole in the message.
  if (constraint === '') return '""';

  if (typeof constraint === 'symbol') {
    constraint = constraint.description;
  }

  // toISOString throws on an invalid date, whose String is 'Invalid Date'.
  if (constraint instanceof Date && !Number.isNaN(constraint.getTime())) {
    return constraint.toISOString();
  }

  return String(constraint);
}

/** The names that a message shows: they are asked for only when its template needs them. */
export interface MessageNames {
  /** The place of the value that failed, from the object that holds its property, such as `title` or `tags[1]`. */
  own(): string;
  /** The place of another property of the same object, by its name in the class. */
  of(property: string): string;
}

const SPECIAL_TOKENS = /\$(?:constraint(\d+)|property\{([^}]*)\}|value|property|target)/g;

/**
 * Builds the text of a message from its template, replacing $constraint1, $constraint2 and so on, $value, $property,
 * $property{name} and $target. One pass reads the template only: the values go in verbatim, so that a value holding
 * `$property` or `$&` stays as it is, and $constraint1 does not match the start of $constraint10. The control characters
 * of the message are escaped, so that a value or a name from the input cannot forge a line or a color where the message
 * is logged.
 */
export function replaceMessageSpecialTokens(template: string, args: ValidationArguments, names: MessageNames): string {
  const { constraints, targetName } = args;
  const value: unknown = args.value;
  const text = template.replace(SPECIAL_TOKENS, (token, position: string | undefined, other: string | undefined) => {
    if (other !== undefined) return names.of(other);
    if (position !== undefined) {
      const index = Number(position) - 1;
      return index >= 0 && index < constraints.length ? constraintToString(constraints[index]) : token;
    }
    if (token === '$value') {
      return typeof value === 'string' || isNumeric(value) || typeof value === 'boolean' ? String(value) : token;
    }
    return token === '$property' ? names.own() : targetName;
  });
  return escapeControlCharacters(text);
}
