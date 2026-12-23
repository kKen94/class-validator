import type { AbstractClass, AnyClass, ClosedClass } from '../interfaces/class-constructor.type.js';
import { isOptionalEntry, isUndefinableEntry } from '../metadata/condition-entries.js';
import type { FieldsOf, MappedType, PartialTypeOptions } from './interfaces/mapped-type.interface.js';
import { checkClass } from '../utils/check-class.util.js';
import { createMappedType } from './utils/copy-metadata.util.js';
import { mappedSource } from './utils/mapped-sources.util.js';

/**
 * Makes a class with the data properties of a class, all of them optional: each property with rules gets
 * `@IsOptional()`, or `@IsUndefinable()` with `skipNullProperties: false`, so that the rules apply only to the values
 * given. It has the rules, the `@JSONSchema()` schemas and the class-transformer decorators of the class, the
 * declared types of its properties when reflect-metadata is loaded, and the initial values of a new instance of it. It
 * does not extend the class, has none of its methods and getters, and leaves out its `@ValidateObject()` rules. It is
 * named `Partial` followed by the name of the class.
 *
 * ```typescript
 * export class UpdateUserDto extends PartialType(CreateUserDto) {}
 * ```
 *
 * @param classRef - The class to take the properties of.
 * @param options - Whether null skips the rules as undefined does.
 */
export function PartialType<T extends object>(
  classRef: AbstractClass<T>,
  options?: PartialTypeOptions,
): MappedType<Partial<FieldsOf<T>>>;
export function PartialType<T extends object>(
  classRef: ClosedClass<T>,
  options?: PartialTypeOptions,
): MappedType<Partial<FieldsOf<T>>>;
export function PartialType(classRef: AnyClass, options?: PartialTypeOptions): MappedType<object> {
  const cls = checkClass('PartialType', classRef);
  return createMappedType({
    helper: `PartialType(${cls.name})`,
    name: `Partial${cls.name}`,
    sources: [mappedSource(cls, () => true)],
    condition: options?.skipNullProperties === false ? isUndefinableEntry : isOptionalEntry,
    copiesObjectRules: false,
  });
}
