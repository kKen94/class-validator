import {
  AnyOf,
  getMetadataStorage,
  IsArray,
  IsInstance,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsTuple,
  nestedClassesOf,
  ValidateEach,
  ValidateNested,
} from '../../src';
import type { AnyClass, RuleDecorator } from '../../src';

class Circle {
  @IsInt() radius = 1;
}
class Square {
  @IsInt() side = 1;
}

/** The classes of the rules that decorators add to a property. */
function classesWith(...rules: RuleDecorator[]): (AnyClass | undefined)[] {
  class Holder {
    value: unknown;
  }
  for (const rule of rules) rule(Holder.prototype, 'value');
  const metadatas = getMetadataStorage().getTargetValidationMetadatas(Holder, false, false);
  expect(metadatas).toHaveLength(rules.length);
  return metadatas.flatMap(nestedClassesOf);
}

const circle = [IsInstance(Circle), ValidateNested()];
const square = [IsInstance(() => Square), ValidateNested()];

describe('nestedClassesOf', () => {
  it('gives undefined, the class that the property declares, for @ValidateNested()', () => {
    expect(classesWith(ValidateNested())).toEqual([undefined]);
    expect(classesWith(ValidateNested({ each: true }), IsInstance(Circle, { each: true }))).toEqual([undefined]);
  });

  it('gives no class for a rule that only checks its value', () => {
    expect(classesWith(IsInstance(Circle), IsString(), IsOptional(), AnyOf([IsInt(), IsInstance(Circle)]))).toEqual([]);
  });

  it('gives the classes of the lists of a rule, and undefined where they name none', () => {
    expect(classesWith(AnyOf([circle, square]))).toEqual([Circle, Square]);
    expect(classesWith(AnyOf([circle, square, IsInt()], { each: true }))).toEqual([Circle, Square]);
    expect(classesWith(AnyOf([ValidateNested(), IsInt()]))).toEqual([undefined]);
    expect(classesWith(IsTuple([circle, IsInt(), ValidateNested(), square]))).toEqual([Circle, undefined, Square]);
  });

  it('reads the lists inside other lists', () => {
    expect(classesWith(ValidateEach([IsArray(), ValidateEach([IsArray(), AnyOf([circle, square])])]))).toEqual([
      Circle,
      Square,
    ]);
    expect(classesWith(AnyOf([[IsInstance(Circle), AnyOf([ValidateNested(), IsObject()])], IsInt()]))).toEqual([
      Circle,
    ]);
  });

  it('takes the class of the same value: of the items for a rule with each', () => {
    class Shapes extends Array<unknown> {}

    expect(
      classesWith(AnyOf([[IsInstance(Shapes), IsInstance(Circle, { each: true }), ValidateNested({ each: true })]])),
    ).toEqual([Circle]);
    expect(classesWith(AnyOf([[IsInstance(Shapes), ValidateNested({ each: true })]]))).toEqual([undefined]);
    expect(classesWith(AnyOf([[IsInstance(Shapes), AnyOf([ValidateNested({ each: true })])]]))).toEqual([undefined]);
    expect(classesWith(AnyOf([[IsInstance(Shapes), IsTuple([ValidateNested()])]]))).toEqual([undefined]);
  });
});
