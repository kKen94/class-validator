// The types of the check functions, as strict projects call them.
import {
  arrayContains,
  arrayNotContains,
  IsIdentityCard,
  isIdentityCard,
  isInt,
  isLatLong,
  isLatitude,
  isLongitude,
  IsPostalCode,
  isPostalCode,
  isURL,
  matches,
} from '../../src/index.js';
import * as root from '../../src/index.js';
import { IS_PHONE_NUMBER, IsPhoneNumber, isPhoneNumber } from '../../src/phone/index.js';

declare function expectType<T>(value: T): void;
declare const input: unknown;

// The check functions take a value of any type, as the validation passes them whatever a property holds.
expectType<boolean>(isLatitude(input));
expectType<boolean>(isLongitude(input));
expectType<boolean>(isLatLong(input));
expectType<boolean>(isURL(input));
expectType<boolean>(matches(input, /a/));
expectType<boolean>(matches(input, 'a', 'i'));
expectType<boolean>(isPhoneNumber(input, 'CH'));
expectType<boolean>(isLatitude(45));

// The lists of values may be read-only, such as those declared as const.
const roles = ['admin', 'editor'] as const;
expectType<boolean>(arrayContains(input, roles));
expectType<boolean>(arrayNotContains(input, roles));

// isInt narrows to the primitive number, which arithmetic takes.
if (isInt(input)) expectType<number>(input + 1);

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
// @ts-expect-error: the region is an ISO 3166-1 alpha-2 country code.
IsPhoneNumber('Switzerland');
// @ts-expect-error: the root entry leaves it out, so that it does not need libphonenumber-js.
void root.IsPhoneNumber;
