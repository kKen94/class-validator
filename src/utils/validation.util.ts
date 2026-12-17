import type { ValidationArguments } from '../interfaces/validation-arguments.interface.js';
import { escapeControlCharacters, quoteName } from './printable-text.util.js';

/**
 * Convert the constraint to a string to be shown in an error. A date is written in ISO 8601, in UTC: the message then
 * reads the same whatever the time zone of the server.
 */
export function constraintToString(constraint: unknown): string {
  if (Array.isArray(constraint)) {
    // Each item as a constraint of its own: join alone would write dates in the time zone of the server, and throw on
    // symbols.
    return (constraint as unknown[]).map(constraintToString).join(', ');
  }

  if (typeof constraint === 'symbol') {
    constraint = constraint.description;
  }

  // toISOString throws on an invalid date, whose String is 'Invalid Date'.
  if (constraint instanceof Date && !Number.isNaN(constraint.getTime())) {
    return constraint.toISOString();
  }

  return String(constraint);
}

const SPECIAL_TOKENS = /\$(?:constraint(\d+)|value|property|target)/g;

/**
 * Builds the text of a message, replacing $constraint1, $constraint2 and so on, $value, $property and $target. One
 * pass reads the template only: the values go in verbatim, so that a value holding `$property` or `$&` stays as it
 * is, and $constraint1 does not match the start of $constraint10. A property name that is not an identifier is quoted,
 * and the control characters of the message are escaped, so that a value or a name from the input cannot forge a
 * line or a color where the message is logged.
 */
export function replaceMessageSpecialTokens(
  message: string | ((args: ValidationArguments) => string),
  validationArguments: ValidationArguments,
): string {
  // typeof, unlike instanceof Function, also recognizes functions made in another realm, such as a vm context.
  const template = typeof message === 'function' ? message(validationArguments) : message;
  if (!template) return '';

  const { constraints, property, targetName } = validationArguments;
  const value: unknown = validationArguments.value;
  const text = template.replace(SPECIAL_TOKENS, (token, position: string | undefined) => {
    if (position !== undefined) {
      const index = Number(position) - 1;
      return index >= 0 && index < constraints.length ? constraintToString(constraints[index]) : token;
    }
    if (token === '$value') {
      return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
        ? String(value)
        : token;
    }
    return token === '$property' ? quoteName(property) : targetName;
  });
  return escapeControlCharacters(text);
}
