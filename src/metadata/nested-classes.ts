import { ValidationTypes } from '../constants/validation-types.constant.js';
import { IS_INSTANCE } from '../decorators/object/is-instance.decorator.js';
import type { AnyClass } from '../interfaces/class-constructor.type.js';
import { IS_TUPLE } from './rule-lists.js';
import type { ValidationMetadata } from './validation-metadata.js';

/**
 * The classes of the objects that a rule validates by their own rules, for the tools that read the rules, such as a
 * framework that checks its classes when it starts. A rule made of lists of rules has those of its lists, where
 * `@IsInstance()` names the class of the objects of `@ValidateNested()`: `[Circle, Square]` for
 * `@AnyOf([[IsInstance(Circle), ValidateNested()], [IsInstance(Square), ValidateNested()]])`. `undefined` stands for the
 * class that the property declares, for example with the `@Type()` of class-transformer: `@ValidateNested()` gives
 * `[undefined]`. A rule that only checks its value gives none.
 */
export function nestedClassesOf(metadata: ValidationMetadata): readonly (AnyClass | undefined)[] {
  return classesOf(metadata, []);
}

/**
 * @param instances - The classes that the rules next to this one name for the value that it is about.
 */
function classesOf(rule: ValidationMetadata, instances: readonly AnyClass[]): readonly (AnyClass | undefined)[] {
  if (rule.type === ValidationTypes.NESTED_VALIDATION) return instances.length > 0 ? instances : [undefined];
  // The lists of a tuple are about its items, those of the other rules about the value of the rule.
  const around = rule.name === IS_TUPLE ? [] : instances;
  return (rule.rules ?? []).flatMap(list =>
    list.flatMap(inner => {
      const named = list
        .filter(({ name, each }) => name === IS_INSTANCE && each === inner.each)
        .map(({ constraints }) => constraints[0] as AnyClass);
      return classesOf(inner, named.length > 0 || inner.each ? named : around);
    }),
  );
}
