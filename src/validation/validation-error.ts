import { escapeControlCharacters, placeInside, quoteName } from '../utils/printable-text.util.js';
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
   * The object whose property failed; for an item, its collection. Not set for a level that stands only for a key of
   * the client.
   *
   * OPTIONAL - set only with the ValidatorOptions.validationError.target option
   */
  declare target?: object;

  /**
   * The name of the property that failed, or the key of the client that leads to it with the `propertyPath` option. For
   * an item, its position in an array or a Set, or its key in a Map or a record, as a string. Empty for an error about
   * an object as a whole: that of an unknown value, or of a rule of `@ValidateObject()`.
   */
  property = '';

  /**
   * The value that failed, which comes from the validated object and may be of any type. It is undefined for a key that
   * class-transformer left out of the instance.
   *
   * OPTIONAL - configurable via the ValidatorOptions.validationError.value option
   */
  declare value?: unknown;

  /**
   * The messages of the rules that the value itself failed, by the key of the rule.
   */
  declare constraints?: Record<string, string>;

  /**
   * The errors nested in the value: those of the properties of an object, and those of the items of a collection.
   */
  declare children?: ValidationError[];

  /**
   * The `context` option of each failed rule that has one, under the key of the rule, as in `constraints`.
   */
  declare contexts?: Record<string, unknown>;

  /**
   * The constraints of each failed rule that has some, under the key of the rule, as in `constraints`: `[2, 20]` for
   * `@Length(2, 20)`. They are the values of the rule itself, not copies.
   *
   * OPTIONAL - set only with the ValidatorOptions.validationError.constraintValues option
   */
  declare constraintValues?: Record<string, unknown[]>;

  /**
   * Describes the error and the errors nested in it, one failed property per line: its failed constraints, then the
   * failures nested in it. A path writes array indexes as `[0]`, and the names that are not identifiers quoted, as
   * `["a b"]`; a name is cut after 100 characters, and the control characters of names and messages are escaped, so that
   * the input cannot forge a line or a color of a log.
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

/** An array index, which has ten digits at most: the property of an item of an array or a Set. */
const ARRAY_INDEX = /^(?:0|[1-9]\d{0,9})$/;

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
  return placeInside(parentPath, ARRAY_INDEX.test(property) ? Number(property) : property);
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
