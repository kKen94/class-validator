// The types of the check functions, as strict projects call them.
import {
  arrayContains,
  arrayNotContains,
  isAlpha,
  isArray,
  isBigInt,
  isDivisibleBy,
  isEnum,
  isHexColor,
  IsIdentityCard,
  isIdentityCard,
  isIMEI,
  isInstance,
  isInt,
  isIPRange,
  isJSON,
  isLatLong,
  isLatitude,
  isLongitude,
  isMailtoURI,
  isMobilePhone,
  isObject,
  IsPostalCode,
  isPostalCode,
  isRgbColor,
  isSlug,
  isTime,
  isURL,
  isVAT,
  matches,
  max,
  min,
  notMatches,
} from '../../src/index.js';
import type { IsHexColorOptions, IsJSONOptions } from '../../src/index.js';
import * as root from '../../src/index.js';
import { IS_PHONE_NUMBER, IsPhoneNumber, isPhoneNumber } from '../../src/phone/index.js';
import type { Equal } from './equal.js';

declare function expectType<T>(value: T): void;
/** The type that a type guard narrows to. */
type Guarded<F> = F extends (value: unknown) => value is infer T ? T : never;
declare const input: unknown;

// The check functions take a value of any type, as the validation passes them whatever a property holds.
expectType<boolean>(isLatitude(input));
expectType<boolean>(isLongitude(input));
expectType<boolean>(isLatLong(input));
expectType<boolean>(isURL(input));
expectType<boolean>(matches(input, /a/));
expectType<boolean>(matches(input, 'a', 'i'));
expectType<boolean>(notMatches(input, /a/));
expectType<boolean>(notMatches(input, 'a', 'i'));
expectType<boolean>(isPhoneNumber(input, 'CH'));
expectType<boolean>(isPhoneNumber(input, ['US', 'PR']));
expectType<boolean>(isLatitude(45));
expectType<boolean>(isSlug(input));
expectType<boolean>(isIPRange(input, 4));
expectType<boolean>(isVAT(input, 'IT'));

// The options of the checks are those of validator.js.
const hexColor: IsHexColorOptions = { require_hashtag: true };
const json: IsJSONOptions = { allow_primitives: true, allow_any_value: false };
expectType<boolean>(isHexColor(input, hexColor));
expectType<boolean>(isJSON(input, json));
expectType<boolean>(isAlpha(input, undefined, { ignore: ' -' }));
expectType<boolean>(isRgbColor(input, { allowSpaces: true }));
expectType<boolean>(isMobilePhone(input, ['it-IT', 'fr-FR'], { strictMode: true }));
expectType<boolean>(isIMEI(input, { allow_hyphens: true }));
expectType<boolean>(isTime(input, { hourFormat: 'hour12', mode: 'withSeconds' }));
expectType<boolean>(isMailtoURI(input, { require_tld: false }));
// @ts-expect-error: the country of a VAT number is one that validator.js knows.
isVAT(input, 'XX');

// The lists of values may be read-only, such as those declared as const.
const roles = ['admin', 'editor'] as const;
expectType<boolean>(arrayContains(input, roles));
expectType<boolean>(arrayNotContains(input, roles));

// isInt narrows to the primitive number, which arithmetic takes.
if (isInt(input)) expectType<number>(input + 1);

// isBigInt narrows to the primitive bigint, which the rules of limits take next to a number.
export const bigintNarrows: Equal<Guarded<typeof isBigInt>, bigint> = true;
expectType<boolean>(min(input, 5n) && min(input, 5) && max(input, 5n) && isDivisibleBy(input, 5n));
// @ts-expect-error: a limit is a number or a bigint, not its text.
min(input, '5');

// isObject and isArray narrow to what they check, and no further: the properties and the items stay unknown.
export const objectNarrows: Equal<Guarded<typeof isObject>, object> = true;
export const arrayNarrows: Equal<Guarded<typeof isArray>, unknown[]> = true;
// @ts-expect-error: isObject takes no type parameter: a cast states the type of the properties.
isObject<{ name: string }>(input);
// @ts-expect-error: isArray takes no type parameter: a check of the items types them.
isArray<string>(input);

// isInstance narrows to the instances of the class, which may be abstract.
abstract class Shape {
  abstract area(): number;
}
if (isInstance(input, Shape)) expectType<number>(input.area());
if (isInstance(input, Date)) expectType<number>(input.getTime());
// @ts-expect-error: the check function has the class at hand, and takes no function that returns it.
isInstance(input, () => Date);
// The constructor of the class may be private.
class Token {
  readonly text: string;

  private constructor(text: string) {
    this.text = text;
  }

  static parse(text: string): Token {
    return new Token(text);
  }
}
if (isInstance(input, Token)) expectType<string>(input.text);
expectType<Token>(Token.parse('a'));
// @ts-expect-error: the same.
isInstance(input, () => Token);
// The type arguments of a generic class are unknown.
class Page<T> {
  items: T[] = [];
}
if (isInstance(input, Page)) {
  const pageIsOfUnknown: Equal<typeof input, Page<unknown>> = true;
  void pageIsOfUnknown;
}
expectType<boolean>(isEnum(input, { Admin: 'admin' }));

// The identity card and postal code checks take 'any' locale, which they also use when none is given.
expectType<boolean>(isIdentityCard(input, 'any'));
expectType<boolean>(isIdentityCard(input));
expectType<boolean>(isPostalCode(input));
IsIdentityCard('any');
IsIdentityCard();
IsPostalCode();
// @ts-expect-error: the locale is one that validator.js knows.
isIdentityCard(input, 'xx-XX');

// The phone number check has an entry of its own, and takes the code of a country.
expectType<'isPhoneNumber'>(IS_PHONE_NUMBER);
IsPhoneNumber('CH');
IsPhoneNumber(['US', 'PR']);
// @ts-expect-error: the region is an ISO 3166-1 alpha-2 country code.
IsPhoneNumber('Switzerland');
// @ts-expect-error: and so is each region of a list.
IsPhoneNumber(['US', 'Puerto Rico']);
// @ts-expect-error: the root entry leaves it out, so that it does not need libphonenumber-js.
void root.IsPhoneNumber;
