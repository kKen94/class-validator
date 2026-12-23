import type { AbstractClass, AnyClass, ClosedClass } from '../interfaces/class-constructor.type.js';
import type { FieldsOf, MappedType } from './interfaces/mapped-type.interface.js';
import { checkClass } from '../utils/check-class.util.js';
import { createMappedType } from './utils/copy-metadata.util.js';
import { mappedSource } from './utils/mapped-sources.util.js';

/** The instances of a class. */
type InstanceOf<C> = C extends AbstractClass<infer T> ? T : C extends ClosedClass<infer T> ? T : never;

/** The intersection of the members of a union: the instances of every class of an `IntersectionType`. */
type UnionToIntersection<U> = (U extends unknown ? (value: U) => void : never) extends (value: infer I) => void
  ? I
  : never;

/**
 * Makes a class with the data properties of every class given: their rules, `@ValidateObject()` rules included,
 * their `@JSONSchema()` schemas and class-transformer decorators, their declared types when reflect-metadata is
 * loaded, and their initial values in a new instance of each class, the later classes winning. A property declared by
 * several classes gets all their rules, and the classes must agree on whether its rules are conditional; for its other
 * decorators, those of the last class that has some win. The classes must also agree on how class-transformer treats
 * their properties by default, which the `@Expose()` or `@Exclude()` on a class gives or, when the class has neither,
 * the one on its nearest ancestor with either. A disagreement throws a TypeError. It does not extend the classes and
 * has none of their methods and getters. It is named `Intersection` followed by the names of the classes.
 *
 * ```typescript
 * export class AuditedUserDto extends IntersectionType(CreateUserDto, AuditDto) {}
 * ```
 *
 * @param classRefs - The classes to take the properties of, one or more.
 */
export function IntersectionType<const C extends readonly [AnyClass<object>, ...AnyClass<object>[]]>(
  ...classRefs: C
): MappedType<FieldsOf<UnionToIntersection<InstanceOf<C[number]>>>> {
  if (classRefs.length === 0) throw new TypeError('IntersectionType() takes one class or more.');
  const classes = classRefs.map(classRef => checkClass('IntersectionType', classRef));
  return createMappedType({
    helper: `IntersectionType(${classes.map(cls => cls.name).join(', ')})`,
    name: `Intersection${classes.map(cls => cls.name).join('')}`,
    sources: classes.map(cls => mappedSource(cls, () => true)),
    copiesObjectRules: true,
  });
}
