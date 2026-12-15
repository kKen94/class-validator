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
   * Value that haven't pass a validation.
   *
   * OPTIONAL - configurable via the ValidatorOptions.validationError.value option
   */
  declare value?: any;

  /**
   * Constraints that failed validation with error messages.
   */
  declare constraints?: Record<string, string>;

  /**
   * Contains all nested validation errors of the property.
   */
  declare children?: ValidationError[];

  /*
   * A transient set of data passed through to the validation result for response mapping
   */
  declare contexts?: Record<string, any>;

  /**
   * Describes the error and the errors nested in it, one failed property per line.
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
      `An instance of ${bold(className ?? 'an object', format)} has failed the validation:\n` +
      (this.constraints ? failedConstraints(this, this.property, format) : '') +
      (this.children ?? []).map(child => nestedFailures(child, this.property, format)).join('')
    );
  }
}

// The helpers of toString are functions rather than private methods, so that toString also works on errors that only
// share the prototype of ValidationError, such as deserialized ones.

interface Format {
  readonly decorate: boolean;
  readonly showConstraintMessages: boolean;
}

function bold(text: string, format: Format): string {
  return format.decorate ? `\x1b[1m${text}\x1b[22m` : text;
}

function failedConstraints(error: ValidationError, path: string, format: Format): string {
  const constraints = error.constraints ?? {};
  const list = (format.showConstraintMessages ? Object.values(constraints) : Object.keys(constraints)).join(', ');
  return ` - property ${bold(path, format)} has failed the following constraints: ${bold(list, format)} \n`;
}

/**
 * The lines of an error nested under the given path. Array indexes read as `[0]`; the error of an unknown nested
 * value, whose property is empty, is about the parent path itself.
 */
function nestedFailures(error: ValidationError, parentPath: string, format: Format): string {
  let property = error.property;
  if (property !== '') {
    property = Number.isInteger(Number(property)) ? `[${property}]` : `${parentPath ? '.' : ''}${property}`;
  }
  const path = parentPath + property;
  if (error.constraints) return failedConstraints(error, path, format);
  return (error.children ?? []).map(child => nestedFailures(child, path, format)).join('');
}
