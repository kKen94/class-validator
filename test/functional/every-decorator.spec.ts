import * as api from '../../src';
import type { MemberDecorator, ValidationArguments, ValidatorConstraintInterface } from '../../src';
import * as jsonSchema from '../../src/json-schema';
import * as phone from '../../src/phone';
import { messagesOf } from '../fixtures/failures';

// What holds for every decorator that the package exports: a new one is checked too, with its arguments below if it
// takes any.

type Factory = (...args: unknown[]) => unknown;

enum Color {
  Red = 'red',
}

@api.ValidatorConstraint({ name: 'isShort' })
class IsShort implements ValidatorConstraintInterface {
  validate(): boolean {
    return false;
  }

  defaultMessage(): string {
    return '$property must be short';
  }
}

const failing = { validate: () => false, defaultMessage: () => '$property is wrong' };

/** The arguments of the decorators that take some, but for the validation options. */
const ARGUMENTS: Readonly<Record<string, readonly unknown[]>> = {
  AllowIf: [() => true],
  AnyOf: [[api.IsInt()]],
  ArrayContains: [[1]],
  ArrayMaxSize: [0],
  ArrayMinSize: [2],
  ArrayNotContains: [[1]],
  ArrayUnique: [(item: unknown) => item],
  Contains: ['a'],
  Equals: ['a'],
  EqualsProperty: ['other'],
  IsAlpha: ['it-IT', { ignore: ' ' }],
  IsAlphanumeric: ['it-IT', { ignore: ' ' }],
  IsBase32: [{ crockford: true }],
  IsBase64: [{ urlSafe: true }],
  IsByteLength: [2, 3],
  IsCreditCard: [{ provider: 'visa' }],
  IsCurrency: [{ symbol: '€' }],
  IsDateString: [{ strict: true }],
  IsDecimal: [{ locale: 'it-IT' }],
  IsDivisibleBy: [7],
  IsEmail: [{ require_tld: false }],
  IsEnum: [Color],
  IsFQDN: [{ require_tld: false }],
  IsHash: ['md5'],
  IsHexColor: [{ require_hashtag: true }],
  IsIBAN: [{ whitelist: ['IT'] }],
  IsIMEI: [{ allow_hyphens: true }],
  IsIP: ['4'],
  IsIPRange: ['4'],
  IsISBN: ['13'],
  IsISO8601: [{ strict: true }],
  IsISSN: [{ require_hyphen: true }],
  IsIdentityCard: ['IT'],
  IsIn: [['a']],
  IsInstance: [IsShort],
  IsMACAddress: [{ no_separators: true }],
  IsMobilePhone: ['it-IT', { strictMode: true }],
  IsNotEmptyObject: [{ nullable: false }],
  IsNotIn: [['a']],
  IsNumber: [{ allowNaN: true }],
  IsNumberString: [{ no_symbols: true }],
  IsPassportNumber: ['IT'],
  IsPhoneNumber: ['IT'],
  IsPostalCode: ['IT'],
  IsRgbColor: [{ includePercentValues: true }],
  IsStrongPassword: [{ minLength: 9 }],
  IsTaxId: ['it-IT'],
  IsTime: [{ mode: 'withSeconds' }],
  IsTuple: [[api.IsInt()]],
  IsUUID: ['4'],
  IsUrl: [{ require_tld: false }],
  IsVAT: ['IT'],
  JSONSchema: [{}],
  Length: [2, 3],
  Matches: ['b', 'i'],
  Max: [0],
  MaxDate: [new Date(0)],
  MaxLength: [0],
  Min: [100],
  MinDate: [new Date(1)],
  MinLength: [100],
  NotContains: ['a'],
  NotEquals: ['a'],
  NotMatches: ['a', 'i'],
  Validate: [IsShort],
  ValidateBy: [{ validator: failing }],
  ValidateEach: [api.IsInt()],
  ValidateIf: [() => true],
  ValidateObject: [failing],
};

/** The rules that check no value: conditions, and what the validation or a schema does with the property. */
const WITHOUT_CHECK = new Set([
  'Allow',
  'AllowIf',
  'IsNullable',
  'IsOptional',
  'IsUndefinable',
  'JSONSchema',
  'ValidateIf',
  'ValidatePromise',
]);

/** The decorators of a class. */
const OF_CLASSES = new Set(['ValidateObject', 'ValidatorConstraint']);

/** The rules whose constraints are not the arguments: those made of functions, of rules or of an enum. */
const OTHER_CONSTRAINTS = new Set([
  'AnyOf',
  'ArrayUnique',
  'IsEnum',
  'IsTuple',
  'Validate',
  'ValidateBy',
  'ValidateEach',
]);

const decorators = Object.entries({ ...api, ...phone, ...jsonSchema }).filter(
  (entry): entry is [string, Factory] =>
    typeof entry[1] === 'function' && /^[A-Z]/.test(entry[0]) && !entry[0].endsWith('Error'),
);
const checks = decorators.filter(([name]) => !WITHOUT_CHECK.has(name) && !OF_CLASSES.has(name));
const withArguments = checks.filter(([name]) => name in ARGUMENTS && !OTHER_CONSTRAINTS.has(name));

/** The messages of a property with the decorator, for a number, a text or no value: each check refuses one of them. */
function messagesWith([name, decorator]: [string, Factory], options?: object): string[] {
  return [5, 'a', undefined].flatMap(value => {
    class Holder {
      field = value;
    }
    const decorate = decorator(...(ARGUMENTS[name] ?? []), ...(options ? [options] : [])) as MemberDecorator;
    decorate(Holder.prototype, 'field');
    return messagesOf(api.validateSync(new Holder()));
  });
}

describe('every decorator', () => {
  it.each(decorators)('@%s() is named by the error of a member that it cannot decorate', (name, decorator) => {
    class Holder {}
    const context = { kind: 'field', name: 'label', static: true, private: false, metadata: {} };

    // A static member, as experimentalDecorators pass it and as standard decorators do.
    for (const member of [
      [Holder, 'label'],
      [undefined, context],
    ]) {
      expect(() => {
        Reflect.apply(decorator(...(ARGUMENTS[name] ?? [])) as Factory, undefined, member);
      }).toThrow(new RegExp(`^@${name}\\(.*\\)`));
    }
  });

  it.each(checks)('@%s() has a default message, which names the property', (...entry) => {
    const messages = messagesWith(entry);

    expect(messages).not.toEqual([]);
    for (const message of messages) expect(message).toMatch(/\bfield\b/);
  });

  it.each(withArguments)('@%s() gives its arguments to a message, as the constraints of the rule', (...entry) => {
    const received: unknown[] = [];
    messagesWith(entry, {
      message: ({ constraints }: ValidationArguments) => {
        received.push(constraints);
        return '';
      },
    });

    expect(received[0]).toEqual(ARGUMENTS[entry[0]]);
  });
});
