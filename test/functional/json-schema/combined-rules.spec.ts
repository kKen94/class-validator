import { ArrayMaxSize, ArrayMinSize, IsByteLength, IsStrongPassword, Length, MaxLength, MinLength } from '../../../src';
import type { MemberDecorator } from '../../../src';
import { targetConstructorToSchema } from '../../../src/json-schema';

/** The schema of a property with the decorators given. */
function schemaOf(decorators: readonly MemberDecorator[]): unknown {
  class Holder {
    value: unknown;
  }
  for (const decorator of decorators) decorator(Holder.prototype, 'value');
  return targetConstructorToSchema(Holder).properties?.value;
}

describe('the schema of a property with several rules', () => {
  // JSON Schema wants whole numbers from zero up there, and refuses the whole schema for any other.
  it.each([-1, 2.5])('says nothing of a length or a size of %d', size => {
    for (const rule of [
      Length(size, size),
      MinLength(size),
      MaxLength(size),
      IsByteLength(size, size),
      IsStrongPassword({ minLength: size }),
    ]) {
      expect(schemaOf([rule])).toStrictEqual({ type: 'string' });
    }
    for (const rule of [ArrayMinSize(size), ArrayMaxSize(size)]) {
      expect(schemaOf([rule])).toStrictEqual({ type: 'array' });
    }
  });

  it('says a length or a size of zero, but for the bytes, which any text has', () => {
    expect(schemaOf([Length(0, 0)])).toStrictEqual({ type: 'string', minLength: 0, maxLength: 0 });
    expect(schemaOf([ArrayMaxSize(0)])).toStrictEqual({ type: 'array', maxItems: 0 });
    expect(schemaOf([IsByteLength(0, 3)])).toStrictEqual({ type: 'string', maxLength: 3 });
  });
});
