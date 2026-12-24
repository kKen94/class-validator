import {
  ArrayMaxSize,
  ArrayMinSize,
  IsByteLength,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsStrongPassword,
  Length,
  MaxLength,
  Min,
  MinLength,
  ValidateBy,
} from '../../../src';
import type { MemberDecorator } from '../../../src';
import { JSONSchema, targetConstructorToSchema } from '../../../src/json-schema';
import type { JsonSchema } from '../../../src/json-schema';

/** The schema of a property with the decorators given. */
function schemaOf(decorators: readonly MemberDecorator[], converters?: Record<string, JsonSchema>): unknown {
  class Holder {
    value: unknown;
  }
  for (const decorator of decorators) decorator(Holder.prototype, 'value');
  return targetConstructorToSchema(Holder, { additionalConverters: converters }).properties?.value;
}

const custom = (name: string): MemberDecorator => ValidateBy({ name, validator: { validate: () => true } });

/** The schema of a property with two rules of the application, whose converters give these schemas. */
function combined(first: JsonSchema, second: JsonSchema): unknown {
  return schemaOf([custom('first'), custom('second')], { first, second });
}

/** The schema of an optional property, whose rule of the application has a converter that gives this schema. */
function optional(rule: JsonSchema): unknown {
  return schemaOf([IsOptional(), custom('rule')], { rule });
}

describe('the schema of a property with several rules', () => {
  it.each(['minimum', 'exclusiveMinimum', 'minLength', 'minItems', 'minProperties', 'minContains'])(
    'has the higher %s of two',
    keyword => {
      expect(combined({ [keyword]: 2 }, { [keyword]: 3 })).toEqual({ [keyword]: 3 });
      expect(combined({ [keyword]: 3 }, { [keyword]: 2 })).toEqual({ [keyword]: 3 });
    },
  );

  it.each(['maximum', 'exclusiveMaximum', 'maxLength', 'maxItems', 'maxProperties', 'maxContains'])(
    'has the lower %s of two',
    keyword => {
      expect(combined({ [keyword]: 2 }, { [keyword]: 3 })).toEqual({ [keyword]: 2 });
      expect(combined({ [keyword]: 3 }, { [keyword]: 2 })).toEqual({ [keyword]: 2 });
    },
  );

  it.each(['items', 'additionalProperties', 'propertyNames'])('has one %s, which says what both say', keyword => {
    expect(combined({ [keyword]: { minLength: 1 } }, { [keyword]: { maxLength: 5 } })).toEqual({
      [keyword]: { minLength: 1, maxLength: 5 },
    });
  });

  it.each([
    ['title', 'A', 'B'],
    ['default', 1, 2],
    ['examples', [1], [2]],
    ['deprecated', false, true],
    ['readOnly', false, true],
    ['writeOnly', false, true],
    ['$comment', 'A', 'B'],
  ])('has the later %s of two', (keyword, first, second) => {
    expect(combined({ [keyword]: first }, { [keyword]: second })).toEqual({ [keyword]: second });
  });

  it('has the values that two lists share, though they are of one length', () => {
    expect(schemaOf([IsIn(['a', 'b']), IsIn(['a', 'c'])])).toEqual({ type: 'string', enum: ['a'] });
  });

  it('accepts nothing when no value can pass two rules', () => {
    for (const rules of [
      [IsString(), IsNumber()],
      [IsNumber(), IsString()],
    ]) {
      const { type, allOf } = schemaOf(rules) as JsonSchema;
      expect([type, ...(allOf ?? []).map(other => (other as JsonSchema).type)].sort()).toEqual(['number', 'string']);
    }
  });

  it('says nothing of a limit that JSON cannot carry', () => {
    expect(schemaOf([Min(10n)])).toStrictEqual({ type: 'number' });
    expect(schemaOf([MaxLength(Infinity)])).toStrictEqual({ type: 'string' });
  });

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

  it('has the lists that @JSONSchema() states in place of those of the rules, but for the required properties', () => {
    expect(schemaOf([IsIn(['a', 'b', 'c']), JSONSchema({ enum: ['a', 'b'] })])).toEqual({
      type: 'string',
      enum: ['a', 'b'],
    });
  });
});

describe('the schema of an optional property', () => {
  it('lets null be one of its values', () => {
    expect(optional({ type: 'string' })).toEqual({ type: ['string', 'null'] });
    expect(optional({ enum: ['a'] })).toEqual({ enum: ['a', null] });
    expect(optional({ const: 'a' })).toEqual({ enum: ['a', null] });
  });

  it.each<[string, JsonSchema]>([
    ['not', { not: { const: 'a' } }],
    ['allOf', { allOf: [{ type: 'string' }] }],
    ['oneOf', { oneOf: [{ type: 'string' }, { type: 'integer' }] }],
    ['$ref', { $ref: '#/$defs/Name' }],
    ['$dynamicRef', { $dynamicRef: '#name' }],
    ['if', { if: { type: 'null' }, then: false }],
  ])('has null as an alternative next to %s, to which it cannot be added', (_keyword, schema) => {
    expect(optional(schema)).toEqual({ anyOf: [schema, { type: 'null' }] });
  });

  it('is left as it is when its keywords are about the values of one type, which null is not', () => {
    expect(optional({ minLength: 1 })).toEqual({ minLength: 1 });
  });
});
