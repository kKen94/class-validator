// The types of the options and of the locales of validator.js, which this package declares itself, against those of
// @types/validator, both ways: a release of either that changes an option fails here, or in
// test/unit/validator-types.spec.ts, which holds them to the code of validator.js.
import type * as ValidatorJS from 'validator';
import type {
  AlphaLocale,
  AlphanumericLocale,
  DecimalLocale,
  HashAlgorithm,
  IBANLocale,
  IdentityCardLocale,
  IsAlphanumericOptions,
  IsAlphaOptions,
  IsBase32Options,
  IsBase64Options,
  IsCreditCardOptions,
  IsCurrencyOptions,
  IsDecimalOptions,
  IsEmailOptions,
  IsFQDNOptions,
  IsIBANOptions,
  IsIMEIOptions,
  IsIpVersion,
  IsISBNVersion,
  IsISO8601Options,
  IsISSNOptions,
  IsJSONOptions,
  IsMACAddressOptions,
  IsMobilePhoneOptions,
  IsNumberStringOptions,
  IsRgbColorOptions,
  IsStrongPasswordOptions,
  IsTimeOptions,
  IsURLOptions,
  MobilePhoneLocale,
  PostalCodeLocale,
  UUIDVersion,
  VATCountryCode,
} from '../../src/index.js';
import type { Equal } from './equal.js';

// The same types.
export const alpha: Equal<IsAlphaOptions, ValidatorJS.IsAlphaOptions> = true;
export const alphanumeric: Equal<IsAlphanumericOptions, ValidatorJS.IsAlphanumericOptions> = true;
export const base32: Equal<IsBase32Options, ValidatorJS.IsBase32Options> = true;
export const base64: Equal<IsBase64Options, ValidatorJS.IsBase64Options> = true;
export const currency: Equal<IsCurrencyOptions, ValidatorJS.IsCurrencyOptions> = true;
export const email: Equal<IsEmailOptions, ValidatorJS.IsEmailOptions> = true;
export const fqdn: Equal<IsFQDNOptions, ValidatorJS.IsFQDNOptions> = true;
export const hash: Equal<HashAlgorithm, ValidatorJS.HashAlgorithm> = true;
export const iban: Equal<IsIBANOptions, ValidatorJS.IsIBANOptions> = true;
export const ibanLocale: Equal<IBANLocale, ValidatorJS.IBANLocale> = true;
export const identityCard: Equal<IdentityCardLocale, ValidatorJS.IdentityCardLocale> = true;
export const imei: Equal<IsIMEIOptions, ValidatorJS.IsIMEIOptions> = true;
export const ip: Equal<IsIpVersion, ValidatorJS.IPVersion> = true;
export const isbn: Equal<IsISBNVersion, ValidatorJS.ISBNVersion> = true;
export const iso8601: Equal<IsISO8601Options, ValidatorJS.IsISO8601Options> = true;
export const issn: Equal<IsISSNOptions, ValidatorJS.IsISSNOptions> = true;
export const macAddress: Equal<IsMACAddressOptions, ValidatorJS.IsMACAddressOptions> = true;
export const mobilePhone: Equal<IsMobilePhoneOptions, ValidatorJS.IsMobilePhoneOptions> = true;
export const rgbColor: Equal<IsRgbColorOptions, ValidatorJS.IsRgbColorOptions> = true;
export const time: Equal<IsTimeOptions, ValidatorJS.IsTimeOptions> = true;
export const uuid: Equal<UUIDVersion, ValidatorJS.UUIDVersion> = true;
export const vat: Equal<VATCountryCode, ValidatorJS.VATCountryCode> = true;

/** What the first type accepts and the second does not. */
type Beyond<A, B> = Exclude<A, B>;
/** The options of a type without one of them. */
type Others<T, Key extends keyof T> = { [Name in keyof T as Exclude<Name, Key>]: T[Name] };

// Ours have the locales that validator.js knows and @types/validator lacks. A release that adds them there fails here:
// take them off this list.
export const alphaLocale: Equal<
  Beyond<AlphaLocale, ValidatorJS.AlphaLocale>,
  | 'az-AZ'
  | 'bn'
  | 'bn-BD'
  | 'bn-IN'
  | 'eo'
  | 'fa'
  | 'fa-AF'
  | 'fi-FI'
  | 'fr-CA'
  | 'gu-IN'
  | 'hi-IN'
  | 'ja-JP'
  | 'kk-KZ'
  | 'kn-IN'
  | 'ko-KR'
  | 'ml-IN'
  | 'or-IN'
  | 'pa-IN'
  | 'si-LK'
  | 'ta-IN'
  | 'te-IN'
  | 'th-TH'
  | 'vi-VN'
> = true;
export const decimalLocale: Equal<
  Beyond<DecimalLocale, ValidatorJS.DecimalLocale>,
  | 'bn-BD'
  | 'bn-IN'
  | 'eo'
  | 'fa-AF'
  | 'fa-IR'
  | 'fr-CA'
  | 'gu-IN'
  | 'hi-IN'
  | 'id-ID'
  | 'kk-KZ'
  | 'kn-IN'
  | 'ml-IN'
  | 'or-IN'
  | 'pa-IN'
  | 'si-LK'
  | 'ta-IN'
  | 'te-IN'
  | 'vi-VN'
> = true;
export const mobilePhoneLocale: Equal<Beyond<MobilePhoneLocale, ValidatorJS.MobilePhoneLocale>, 'fr-DJ'> = true;
export const postalCodeLocale: Equal<Beyond<PostalCodeLocale, ValidatorJS.PostalCodeLocale>, 'MC'> = true;
// The two checks know the same locales.
export const alphanumericLocale: Equal<AlphanumericLocale, AlphaLocale> = true;

// Theirs have nothing more, but for a locale that validator.js throws for.
export const alphaLocaleOfTypes: Equal<Beyond<ValidatorJS.AlphaLocale, AlphaLocale>, 'es-AR'> = true;
export const alphanumericLocaleOfTypes: Equal<
  Beyond<ValidatorJS.AlphanumericLocale, AlphanumericLocale>,
  'es-AR'
> = true;
export const decimalLocaleOfTypes: Equal<Beyond<ValidatorJS.DecimalLocale, DecimalLocale>, never> = true;
export const mobilePhoneLocaleOfTypes: Equal<Beyond<ValidatorJS.MobilePhoneLocale, MobilePhoneLocale>, never> = true;
export const postalCodeLocaleOfTypes: Equal<Beyond<ValidatorJS.PostalCodeLocale, PostalCodeLocale>, never> = true;

// The code takes an option that theirs lack.
export const json: Equal<Others<IsJSONOptions, 'allow_any_value'>, ValidatorJS.IsJSONOptions> = true;

// The options that are more exact than theirs.
// - An empty provider is no provider, which the absence of the option says.
export const creditCard: Equal<
  { provider?: IsCreditCardOptions['provider'] | '' },
  { provider?: ValidatorJS.IsCreditCardOptions['provider'] }
> = true;
// - The locale of a number is one whose decimal separator validator.js knows. Theirs takes the locales of isAlpha: with
//   `he`, which has no separator there, `1n5` passes for a number.
export const decimal: Equal<Others<IsDecimalOptions, 'locale'>, Others<ValidatorJS.IsDecimalOptions, 'locale'>> = true;
export const numberString: Equal<
  Others<IsNumberStringOptions, 'locale'>,
  Others<ValidatorJS.IsNumericOptions, 'locale'>
> = true;
export const localesOfNumbers: Equal<
  [IsDecimalOptions['locale'], IsNumberStringOptions['locale']],
  [DecimalLocale | undefined, DecimalLocale | undefined]
> = true;
// - No URL passes a length of `false`, which theirs takes: `validate_length: false` turns the limit off.
export const url: Equal<
  Others<IsURLOptions, 'max_allowed_length'>,
  Others<ValidatorJS.IsURLOptions, 'max_allowed_length'>
> = true;
export const urlLength: Equal<IsURLOptions['max_allowed_length'], number | undefined> = true;
// - A password passes or fails: the options of the score, which validator.js returns with `returnScore`, are left out.
export const strongPassword: Equal<
  IsStrongPasswordOptions,
  Others<
    ValidatorJS.StrongPasswordOptions,
    | 'returnScore'
    | 'pointsPerUnique'
    | 'pointsPerRepeat'
    | 'pointsForContainingLower'
    | 'pointsForContainingUpper'
    | 'pointsForContainingNumber'
    | 'pointsForContainingSymbol'
  >
> = true;
