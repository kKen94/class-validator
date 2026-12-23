import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { checkOptions, namedValidateBy } from '../../utils/decorator.util.js';
import * as isRgbColorValidatorModule from 'validator/lib/isRgbColor.js';
import { fromModule } from '../../utils/from-module.util.js';

const isRgbColorValidator = /* @__PURE__ */ fromModule(isRgbColorValidatorModule);

/**
 * The options of `isRgbColor` and `@IsRgbColor()`.
 */
export interface IsRgbColorOptions {
  /**
   * Whether percentages pass, as in `rgb(5%,5%,5%)`. True by default.
   */
  includePercentValues?: boolean;

  /**
   * Whether spaces pass, as in `rgb(5, 5, 5)`. False by default.
   */
  allowSpaces?: boolean;
}

/**
 * The name of the rule of `@IsRgbColor()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_RGB_COLOR = 'isRgbColor';

/** Throws for a boolean, which JavaScript lets through, and which does not say what option it sets. */
function assertOptions(name: string, options: unknown): void {
  if (options === undefined || typeof options === 'object') return;
  throw new TypeError(`${name} takes options, such as { includePercentValues: false }.`);
}

/**
 * Checks if the string is an `rgb()` or `rgba()` color. Percentages, as in `rgb(5%,5%,5%)`, pass unless the
 * `includePercentValues` option is false, and spaces, as in `rgb(5, 5, 5)`, only when the `allowSpaces` option is true.
 * If given value is not a string, then it returns false.
 */
export function isRgbColor(value: unknown, options?: IsRgbColorOptions): boolean {
  assertOptions('isRgbColor()', options);
  // validator.js reads a second argument that is undefined as a request to refuse percentages.
  return typeof value === 'string' && isRgbColorValidator(value, options ?? {});
}

/**
 * Checks if the string is an `rgb()` or `rgba()` color. Percentages, as in `rgb(5%,5%,5%)`, pass unless the
 * `includePercentValues` option is false, and spaces, as in `rgb(5, 5, 5)`, only when the `allowSpaces` option is true.
 * If given value is not a string, then it returns false.
 */
export function IsRgbColor(options?: IsRgbColorOptions, validationOptions?: ValidationOptions): MemberDecorator {
  assertOptions('@IsRgbColor()', options);
  checkOptions('@IsRgbColor()', options);
  return namedValidateBy(
    '@IsRgbColor()',
    {
      name: IS_RGB_COLOR,
      constraints: [options],
      validator: {
        validate: (value): boolean => isRgbColor(value, options),
        defaultMessage: () => '$property must be RGB color',
      },
    },
    validationOptions,
  );
}
