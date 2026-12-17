import { escapeControlCharacters, isIdentifier, quoteName } from '../utils/printable-text.util.js';
import { isSharedInstance, nameSharedClass } from '../utils/shared-class.util.js';

/**
 * Validation error description.
 *
 * The optional fields are declared, not defined: an error carries only the keys that the validation set, so that a
 * logged or serialized error shows no empty ones and `'target' in error` tells whether the target was exposed.
 */
export class ValidationError {
  static {
    nameSharedClass(this, 'ValidationError');
  }

  /**
   * Also recognizes the errors of the other build of the library: an application may load both the ESM and the
   * CommonJS build, and catch with the classes of one the errors that the other made.
   */
  static [Symbol.hasInstance](value: unknown): boolean {
    return isSharedInstance(this, ValidationError, 'ValidationError', value);
  }

  /**
   * Object that was validated.
   *
   * OPTIONAL - set only with the ValidatorOptions.validationError.target option
   */
  declare target?: object;

  /**
   * Object's property that haven't pass validation. Empty on the error of an unknown value, which is about the whole
   * object.
   */
  property = '';

  /**
   * Value that haven't pass a validation. It comes from the validated object, and may be of any type.
   *
   * OPTIONAL - configurable via the ValidatorOptions.validationError.value option
   */
  declare value?: unknown;

  /**
   * Constraints that failed validation with error messages.
   */
  declare constraints?: Record<string, string>;

  /**
   * Contains all nested validation errors of the property.
   */
  declare children?: ValidationError[];

  /**
   * The `context` option of each failed rule that has one, under the key of the rule, as in `constraints`.
   */
  declare contexts?: Record<string, unknown>;

  /**
   * Describes the error and the errors nested in it, one failed property per line: its failed constraints, then the
   * failures nested in it. A path writes array indexes as `[0]`, and the names that are not identifiers quoted, as
   * `["a b"]`; the control characters of names and messages are escaped, so that the input cannot forge a line or a
   * color of a log.
   *
   * @param options.decorate wraps the property names and the constraints in ANSI codes that make them bold
   * @param options.showConstraintMessages lists the messages of the constraints instead of their names
   */
  toString(options: { decorate?: boolean; showConstraintMessages?: boolean } = {}): string {
    const format: Format = {
      decorate: options.decorate ?? false,
      showConstraintMessages: options.showConstraintMessages ?? false,
    };
    // A target made by Object.create(null) has no constructor.
    const className = (this.target as { constructor?: { name?: string } } | undefined)?.constructor?.name;
    return (
      `An instance of ${bold(escapeControlCharacters(className ?? 'an object'), format)} has failed the validation:\n` +
      failures(this, pathOf('', this.property), format)
    );
  }
}

// The helpers of toString are functions rather than private methods, so that toString also works on errors that only
// share the prototype of ValidationError, such as deserialized ones.

interface Format {
  readonly decorate: boolean;
  readonly showConstraintMessages: boolean;
}

/** An array index: the property of an item of an array or a Set. */
const ARRAY_INDEX = /^(?:0|[1-9]\d*)$/;

function bold(text: string, format: Format): string {
  return format.decorate ? `\x1b[1m${text}\x1b[22m` : text;
}

/**
 * The path of a property under the path of its parent. An error whose property is empty, of an unknown nested value or
 * of a rule of `@ValidateObject()`, is about the parent path itself.
 */
function pathOf(parentPath: string, property: string): string {
  if (property === '') return parentPath;
  if (parentPath === '') return quoteName(property);
  if (isIdentifier(property)) return `${parentPath}.${property}`;
  return ARRAY_INDEX.test(property) ? `${parentPath}[${property}]` : `${parentPath}[${quoteName(property)}]`;
}

/**
 * The lines of an error: its failed constraints, if any, then those of the errors nested in it.
 */
function failures(error: ValidationError, path: string, format: Format): string {
  const constraints = error.constraints ?? {};
  const names = format.showConstraintMessages ? Object.values(constraints) : Object.keys(constraints);
  // At the root, an error with an empty property is about the object itself: a rule of @ValidateObject(), or an
  // unknown value.
  const subject = path === '' ? 'the object' : `property ${bold(path, format)}`;
  const line =
    names.length > 0
      ? ` - ${subject} has failed the following constraints: ` +
        `${bold(names.map(escapeControlCharacters).join(', '), format)} \n`
      : '';
  return line + (error.children ?? []).map(child => failures(child, pathOf(path, child.property), format)).join('');
}
