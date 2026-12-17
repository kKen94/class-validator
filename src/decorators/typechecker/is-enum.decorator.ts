import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsEnum()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ENUM = 'isEnum';

/**
 * The values of an enum. TypeScript also gives each member of a numeric enum a reverse mapping, from the number back
 * to the name: `enum Level { Low = 1 }` compiles to `{ Low: 1, '1': 'Low' }`. The names are not values of the enum, so
 * the keys that map a number back to the name holding it are left out.
 */
function enumValues(entity: object): unknown[] {
  const members = entity as Record<string, unknown>;
  return Object.keys(members)
    .filter(key => {
      const value = members[key];
      return !(typeof value === 'string' && typeof members[value] === 'number' && String(members[value]) === key);
    })
    .map(key => members[key]);
}

/**
 * Checks if a given value is the member of the provided enum.
 */
export function isEnum(value: unknown, entity: object): boolean {
  return enumValues(entity).includes(value);
}

/**
 * Checks if a given value is the member of the provided enum.
 */
export function IsEnum(entity: object, validationOptions?: ValidationOptions): MemberDecorator {
  // The values are read once, when the class is defined: the check and the message use the same list.
  const values = enumValues(entity);
  const allowed = new Set(values);
  return namedValidateBy(
    '@IsEnum()',
    {
      name: IS_ENUM,
      constraints: [entity, values],
      validator: {
        validate: (value): boolean => allowed.has(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be one of the following values: $constraint2',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
