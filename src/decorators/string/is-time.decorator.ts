import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isTimeValidatorModule from 'validator/lib/isTime.js';
import { fromModule } from '../../utils/from-module.util.js';

const isTimeValidator = /* @__PURE__ */ fromModule(isTimeValidatorModule);

/**
 * The options of `isTime` and `@IsTime()`.
 */
export interface IsTimeOptions {
  /**
   * The hours: from 0 to 23 with `hour24`, the default, or from 1 to 12 with `hour12`, and ` AM` or ` PM` at the end.
   */
  hourFormat?: 'hour24' | 'hour12';

  /**
   * The seconds: `default` refuses them, `withSeconds` requires them, and `withOptionalSeconds` lets them pass.
   */
  mode?: 'default' | 'withSeconds' | 'withOptionalSeconds';
}

/**
 * The name of the rule of `@IsTime()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_TIME = 'isTime';

/** The formats of each mode, as the message names them. */
const FORMATS = {
  default: ['HH:MM'],
  withSeconds: ['HH:MM:SS'],
  withOptionalSeconds: ['HH:MM', 'HH:MM:SS'],
} as const;

/**
 * Checks if the string is a time of the day, such as `21:05` or `9:05`. The `mode` option asks for the seconds, or lets
 * them pass, and with the `hourFormat` option `hour12` the hours go from 1 to 12, with ` AM` or ` PM` at the end.
 * If given value is not a string, then it returns false.
 */
export function isTime(value: unknown, options?: IsTimeOptions): boolean {
  return typeof value === 'string' && isTimeValidator(value, options);
}

/**
 * Checks if the string is a time of the day, such as `21:05` or `9:05`. The `mode` option asks for the seconds, or lets
 * them pass, and with the `hourFormat` option `hour12` the hours go from 1 to 12, with ` AM` or ` PM` at the end.
 * If given value is not a string, then it returns false.
 */
export function IsTime(options?: IsTimeOptions, validationOptions?: ValidationOptions): MemberDecorator {
  const suffix = options?.hourFormat === 'hour12' ? ' AM/PM' : '';
  const formats = FORMATS[options?.mode ?? 'default'].map(format => format + suffix).join(' or ');
  return namedValidateBy(
    '@IsTime()',
    {
      name: IS_TIME,
      constraints: [options],
      validator: {
        validate: (value): boolean => isTime(value, options),
        defaultMessage: () => `$property must be a time in the format ${formats}`,
      },
    },
    validationOptions,
  );
}
