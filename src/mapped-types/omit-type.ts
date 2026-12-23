import type { AbstractClass, AnyClass, ClosedClass } from '../interfaces/class-constructor.type.js';
import type { FieldsOf, MappedType } from './interfaces/mapped-type.interface.js';
import { checkClass } from '../utils/check-class.util.js';
import { createMappedType } from './utils/copy-metadata.util.js';
import { checkKeys, mappedSource } from './utils/mapped-sources.util.js';

/**
 * Makes a class with the data properties of a class but those that the keys name: their rules, `@JSONSchema()`
 * schemas and class-transformer decorators, their declared types when reflect-metadata is loaded, and their initial
 * values in a new instance of the class. It does not extend the class, has none of its methods and getters, and leaves
 * out its `@ValidateObject()` rules. It is named `Omit` followed by the name of the class.
 *
 * ```typescript
 * export class PublicUserDto extends OmitType(CreateUserDto, ['password']) {}
 * ```
 *
 * @param classRef - The class to take the properties of.
 * @param keys - The properties to leave out.
 */
export function OmitType<T extends object, const K extends Extract<keyof FieldsOf<T>, string>>(
  classRef: AbstractClass<T>,
  keys: readonly K[],
): MappedType<Omit<FieldsOf<T>, K>>;
export function OmitType<T extends object, const K extends Extract<keyof FieldsOf<T>, string>>(
  classRef: ClosedClass<T>,
  keys: readonly K[],
): MappedType<Omit<FieldsOf<T>, K>>;
export function OmitType(classRef: AnyClass, keys: readonly string[]): MappedType<object> {
  const cls = checkClass('OmitType', classRef);
  const omitted = checkKeys(`OmitType(${cls.name}, keys)`, keys);
  return createMappedType({
    helper: `OmitType(${cls.name}, [${omitted.map(key => `'${key}'`).join(', ')}])`,
    name: `Omit${cls.name}`,
    sources: [mappedSource(cls, property => !omitted.includes(property))],
    copiesObjectRules: false,
  });
}
