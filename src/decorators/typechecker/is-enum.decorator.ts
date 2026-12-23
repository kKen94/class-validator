import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { lazyConstraints, type Refusal } from '../../utils/lazy-value.util.js';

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
 * The constraints of `@IsEnum()`: the enum and its values. Any object can be an enum, a class with static members
 * included, but for an array, whose keys would be the positions of its items.
 */
function enumConstraints(entity: unknown, refuse: Refusal): [entity: object, values: unknown[]] {
  if (Array.isArray(entity)) throw new TypeError('@IsEnum() takes an enum, not an array: use @IsIn().');
  if ((typeof entity !== 'object' && typeof entity !== 'function') || entity === null) {
    throw refuse('an enum', 'TheEnum');
  }
  return [entity, enumValues(entity)];
}

/**
 * Checks if a given value is the member of the provided enum.
 */
export function isEnum(value: unknown, entity: object): boolean {
  return enumValues(entity).includes(value);
}

/**
 * Checks if a given value is the member of the provided enum.
 *
 * @param entity - The enum. When a cycle of imports leaves it undefined, give an arrow function that returns it, which
 *   is called when the rule is first used.
 */
export function IsEnum(
  // A list is no enum: `@IsIn()` takes one.
  entity: (object & { readonly [Symbol.iterator]?: never }) | (() => object),
  validationOptions?: ValidationOptions,
): MemberDecorator {
  // The values are read once: the check and the message use the same list.
  const { constraints, read } = lazyConstraints('IsEnum', entity, 2, enumConstraints);
  let allowed: Set<unknown> | undefined;
  return namedValidateBy(
    '@IsEnum()',
    {
      name: IS_ENUM,
      constraints,
      validator: {
        validate: (value, args): boolean => (allowed ??= new Set(read(args)[1])).has(value),
        defaultMessage: () => '$property must be one of the following values: $constraint2',
      },
    },
    validationOptions,
  );
}
