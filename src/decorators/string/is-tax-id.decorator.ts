import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isTaxIDValidatorModule from 'validator/lib/isTaxID.js';
import { fromModule } from '../../utils/from-module.util.js';

const isTaxIDValidator = /* @__PURE__ */ fromModule(isTaxIDValidatorModule);

/**
 * The name of the rule of `@IsTaxId()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_TAX_ID = 'isTaxId';

/**
 * Checks if the string is a valid tax ID. Default locale is `en-US`.
 * If given value is not a string, then it returns false.
 *
 * Supported locales: bg-BG, cs-CZ, de-AT, de-DE, dk-DK, el-CY, el-GR, en-CA,
 * en-IE, en-US, es-ES, et-EE, fi-FI, fr-BE, fr-FR, fr-LU, hr-HR, hu-HU, it-IT,
 * lv-LV, mt-MT, nl-NL, pl-PL, pt-BR, pt-PT, ro-RO, sk-SK, sl-SI, sv-SE.
 */
export function isTaxId(value: unknown, locale?: string): boolean {
  // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- an empty locale gives the default too.
  return typeof value === 'string' && isTaxIDValidator(value, locale || 'en-US');
}

/**
 * Checks if the string is a valid tax ID. Default locale is `en-US`.
 * If given value is not a string, then it returns false.
 *
 * Supported locales: bg-BG, cs-CZ, de-AT, de-DE, dk-DK, el-CY, el-GR, en-CA,
 * en-IE, en-US, es-ES, et-EE, fi-FI, fr-BE, fr-FR, fr-LU, hr-HR, hu-HU, it-IT,
 * lv-LV, mt-MT, nl-NL, pl-PL, pt-BR, pt-PT, ro-RO, sk-SK, sl-SI, sv-SE.
 */
export function IsTaxId(locale?: string, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsTaxId()',
    {
      name: IS_TAX_ID,
      constraints: [locale],
      validator: {
        validate: (value): boolean => isTaxId(value, locale),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a Tax Identification Number',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
