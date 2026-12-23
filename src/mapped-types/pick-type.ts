import type { AbstractClass, AnyClass, ClosedClass } from '../interfaces/class-constructor.type.js';
import type { FieldsOf, MappedType } from './interfaces/mapped-type.interface.js';
import { checkClass } from '../utils/check-class.util.js';
import { createMappedType, memberOf } from './utils/copy-metadata.util.js';
import { checkKeys, mappedSource } from './utils/mapped-sources.util.js';

/**
 * Makes a class with the data properties of a class that the keys name: their rules, `@JSONSchema()` schemas and
 * class-transformer decorators, their declared types when reflect-metadata is loaded, and their initial values in a
 * new instance of the class. It does not extend the class, has none of its methods, and leaves out its
 * `@ValidateObject()` rules. A key that names a getter without a setter, or a method, throws a TypeError: such a
 * property has no value to copy. It is named `Pick` followed by the name of the class.
 *
 * ```typescript
 * export class LoginDto extends PickType(CreateUserDto, ['email', 'password']) {}
 * ```
 *
 * @param classRef - The class to take the properties of.
 * @param keys - The properties to take.
 */
export function PickType<T extends object, const K extends Extract<keyof FieldsOf<T>, string>>(
  classRef: AbstractClass<T>,
  keys: readonly K[],
): MappedType<Pick<FieldsOf<T>, K>>;
export function PickType<T extends object, const K extends Extract<keyof FieldsOf<T>, string>>(
  classRef: ClosedClass<T>,
  keys: readonly K[],
): MappedType<Pick<FieldsOf<T>, K>>;
export function PickType(classRef: AnyClass, keys: readonly string[]): MappedType<object> {
  const cls = checkClass('PickType', classRef);
  const picked = checkKeys(`PickType(${cls.name}, keys)`, keys);
  const helper = `PickType(${cls.name}, [${picked.map(key => `'${key}'`).join(', ')}])`;
  for (const key of picked) {
    const member = memberOf(cls, key);
    if (member !== undefined) {
      throw new TypeError(`${helper}: ${key} is a ${member} of ${cls.name}, which a mapped type cannot copy.`);
    }
  }
  return createMappedType({
    helper,
    name: `Pick${cls.name}`,
    sources: [mappedSource(cls, property => picked.includes(property))],
    copiesObjectRules: false,
  });
}
