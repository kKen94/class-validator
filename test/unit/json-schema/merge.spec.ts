import {
  allowNull,
  clone,
  deepEqual,
  intersect,
  isPlainObject,
  override,
  typeValue,
} from '../../../src/json-schema/utils/merge.util';
import type { JsonSchema } from '../../../src/json-schema';

describe('isPlainObject', () => {
  it('accepts the objects of a JSON schema only', () => {
    expect(isPlainObject({})).toBe(true);
    expect(isPlainObject(Object.create(null))).toBe(true);
    expect(isPlainObject([])).toBe(false);
    expect(isPlainObject(null)).toBe(false);
    expect(isPlainObject(new Date())).toBe(false);
    expect(isPlainObject(new (class Schema {})())).toBe(false);
  });
});

describe('clone', () => {
  it('copies arrays and plain objects, and keeps a key named __proto__ as a key', () => {
    const source = JSON.parse('{"__proto__": {"polluted": true}, "list": [{"a": 1}]}') as Record<string, unknown>;
    const copy = clone(source);
    expect(copy).toEqual(source);
    expect(copy.list).not.toBe(source.list);
    expect(Object.hasOwn(copy, '__proto__')).toBe(true);
    expect(Object.getPrototypeOf(copy)).toBe(Object.prototype);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('keeps other objects as they are', () => {
    const pattern = /a/u;
    expect(clone({ pattern }).pattern).toBe(pattern);
  });
});

describe('deepEqual', () => {
  it('compares JSON values', () => {
    expect(deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] })).toBe(true);
    expect(deepEqual([1, 2], [1, 2, 3])).toBe(false);
    expect(deepEqual([1], { 0: 1 })).toBe(false);
    expect(deepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(deepEqual({ a: 1, b: undefined }, { a: 1, c: undefined })).toBe(false);
    expect(deepEqual(1, '1')).toBe(false);
    expect(deepEqual(null, {})).toBe(false);
  });
});

describe('intersect', () => {
  it('keeps the types both schemas accept, an integer being a number', () => {
    expect(intersect({ type: 'number' }, { type: 'integer' })).toEqual({ type: 'integer' });
    expect(intersect({ type: 'integer' }, { type: 'number' })).toEqual({ type: 'integer' });
    expect(intersect({ type: ['string', 'null'] }, { type: ['null', 'string', 'number'] })).toEqual({
      type: ['string', 'null'],
    });
    expect(intersect({ type: ['number', 'string'] }, { type: 'string' })).toEqual({ type: 'string' });
  });

  it('applies both types when no type is common to them, so that the schema accepts nothing', () => {
    expect(intersect({ type: 'string' }, { type: 'boolean' })).toEqual({
      type: 'string',
      allOf: [{ type: 'boolean' }],
    });
  });

  it('keeps the values both lists allow, or applies both lists', () => {
    expect(intersect({ enum: ['a', 'b', 1] }, { enum: ['b', 1, 2] })).toEqual({ enum: ['b', 1] });
    expect(intersect({ enum: ['a'] }, { enum: ['b'] })).toEqual({ enum: ['a'], allOf: [{ enum: ['b'] }] });
  });

  it('keeps the stricter bound', () => {
    expect(intersect({ minLength: 2, maxLength: 9 }, { minLength: 3, maxLength: 5 })).toEqual({
      minLength: 3,
      maxLength: 5,
    });
    expect(intersect({ minimum: 4, maxItems: 1 }, { minimum: 2, maxItems: 3 })).toEqual({ minimum: 4, maxItems: 1 });
  });

  // Schemas of other drafts, or that a converter of the user's writes, may give keywords other types.
  it('applies both bounds that are not numbers', () => {
    expect(intersect({ exclusiveMinimum: 1 }, { exclusiveMinimum: true } as never)).toEqual({
      exclusiveMinimum: 1,
      allOf: [{ exclusiveMinimum: true }],
    });
    expect(intersect({ maximum: 1 }, { maximum: '2' } as never)).toEqual({ maximum: 1, allOf: [{ maximum: '2' }] });
  });

  it('requires unique items when either schema does, and joins the required properties', () => {
    expect(intersect({ uniqueItems: false }, { uniqueItems: true })).toEqual({ uniqueItems: true });
    expect(intersect({ uniqueItems: true }, { uniqueItems: false })).toEqual({ uniqueItems: true });
    expect(intersect({ required: ['a', 'b'] }, { required: ['b', 'c'] })).toEqual({ required: ['a', 'b', 'c'] });
  });

  it('intersects the subschemas of the items and of each property', () => {
    expect(intersect({ items: { type: 'number' } }, { items: { type: 'integer', minimum: 0 } })).toEqual({
      items: { type: 'integer', minimum: 0 },
    });
    expect(intersect({ items: true }, { items: { type: 'string' } })).toEqual({ items: { type: 'string' } });
    expect(intersect({ items: { type: 'string' } }, { items: true })).toEqual({ items: { type: 'string' } });
    expect(intersect({ additionalProperties: { type: 'string' } }, { additionalProperties: false })).toEqual({
      additionalProperties: false,
    });
    expect(
      intersect(
        { properties: { a: { type: 'string' }, b: { type: 'number' } } },
        { properties: { b: { type: 'integer' }, c: {} } },
      ),
    ).toEqual({ properties: { a: { type: 'string' }, b: { type: 'integer' }, c: {} } });
    expect(
      intersect({ patternProperties: { '^a': { minLength: 1 } } }, { patternProperties: { '^a': { maxLength: 3 } } }),
    ).toEqual({ patternProperties: { '^a': { minLength: 1, maxLength: 3 } } });
  });

  it('joins what both schemas say of each position of a tuple, and of the items after them', () => {
    const pair: JsonSchema = { prefixItems: [{ type: 'number' }, {}], items: false };

    expect(intersect(pair, { items: { maximum: 5 }, maxItems: 2 })).toEqual({
      prefixItems: [{ type: 'number', maximum: 5 }, { maximum: 5 }],
      items: false,
      maxItems: 2,
    });
    expect(intersect({ items: { maximum: 5 } }, pair)).toEqual({
      prefixItems: [{ type: 'number', maximum: 5 }, { maximum: 5 }],
      items: false,
    });
    // A position that one of them does not describe is one of its other items.
    expect(intersect({ prefixItems: [{ minimum: 1 }] }, pair)).toEqual({
      prefixItems: [{ type: 'number', minimum: 1 }, {}],
      items: false,
    });
    expect(intersect(pair, { prefixItems: [{}, {}, { type: 'string' }], items: { type: 'string' } })).toEqual({
      prefixItems: [{ type: 'number' }, {}, false],
      items: false,
    });
  });

  it('applies both values of a keyword whose values cannot combine', () => {
    expect(intersect({ pattern: 'a' }, { pattern: 'b' })).toEqual({ pattern: 'a', allOf: [{ pattern: 'b' }] });
    expect(intersect({ enum: ['a'] }, { enum: 'b' } as never)).toEqual({ enum: ['a'], allOf: [{ enum: 'b' }] });
    expect(intersect({ required: ['a'] }, { required: 'b' } as never)).toEqual({
      required: ['a'],
      allOf: [{ required: 'b' }],
    });
    expect(intersect({ properties: { a: {} } }, { properties: true } as never)).toEqual({
      properties: { a: {} },
      allOf: [{ properties: true }],
    });
  });

  it('keeps the allOf of both schemas once each', () => {
    expect(
      intersect(
        { allOf: [{ pattern: 'a' }], not: { const: 1 } },
        { allOf: [{ pattern: 'a' }, { pattern: 'b' }], not: { const: 2 } },
      ),
    ).toEqual({ not: { const: 1 }, allOf: [{ pattern: 'a' }, { pattern: 'b' }, { not: { const: 2 } }] });
    expect(intersect({ allOf: 'invalid' } as never, { allOf: 'invalid' } as never)).toEqual({});
  });

  it('joins the descriptions, and keeps the later of other annotations', () => {
    expect(intersect({ description: 'One.', title: 'A' }, { description: 'Two.', title: 'B' })).toEqual({
      description: 'One.\nTwo.',
      title: 'B',
    });
    expect(intersect({ description: 'One.' }, { description: 2 } as never)).toEqual({ description: 2 });
  });

  it('ignores the keywords whose value is undefined', () => {
    expect(intersect({ type: 'string' }, { type: undefined, minLength: 1 })).toEqual({ type: 'string', minLength: 1 });
  });
});

describe('typeValue', () => {
  it('writes one type as itself and other counts as a list', () => {
    expect(typeValue(['string'])).toBe('string');
    expect(typeValue(['string', 'null'])).toEqual(['string', 'null']);
    expect(typeValue([])).toEqual([]);
  });
});

describe('override', () => {
  it('merges nested objects, joins the required properties and replaces other values with a copy', () => {
    const examples = [{ name: 'Ada' }];
    const result = override(
      { type: 'object', properties: { name: { type: 'string' } }, required: ['name'], examples: [] },
      { properties: { name: { maxLength: 3 } }, required: ['age'], examples },
    );
    expect(result).toEqual({
      type: 'object',
      properties: { name: { type: 'string', maxLength: 3 } },
      required: ['name', 'age'],
      examples: [{ name: 'Ada' }],
    });
    expect(result.examples).not.toBe(examples);
    expect(override({ required: 'name' } as never, { required: ['age'] })).toEqual({ required: ['age'] });
  });
});

describe('allowNull', () => {
  it('adds null to the type and the values', () => {
    expect(allowNull({ type: 'string', minLength: 1 })).toEqual({ type: ['string', 'null'], minLength: 1 });
    expect(allowNull({ type: ['string', 'null'] })).toEqual({ type: ['string', 'null'] });
    expect(allowNull({ type: 'string', enum: ['a'] })).toEqual({ type: ['string', 'null'], enum: ['a', null] });
    expect(allowNull({ enum: ['a', null] })).toEqual({ enum: ['a', null] });
    expect(allowNull({ type: 'string', const: 'a' })).toEqual({ type: ['string', 'null'], enum: ['a', null] });
    expect(allowNull({ type: 'null', const: null })).toEqual({ type: 'null', enum: [null] });
  });

  it('drops a rejection of null, and keeps a schema that accepts null as it is', () => {
    expect(allowNull({ minLength: 1, not: { type: 'null' } })).toEqual({ minLength: 1 });
    expect(allowNull({})).toEqual({});
    expect(allowNull({ minLength: 1 })).toEqual({ minLength: 1 });
  });

  it('adds null to the alternatives of a union that says nothing else', () => {
    const anyOf: JsonSchema[] = [{ type: 'string' }, { type: 'integer' }];

    expect(allowNull({ anyOf, description: 'A code' })).toEqual({
      description: 'A code',
      anyOf: [...anyOf, { type: 'null' }],
    });
    // Next to another keyword, the union would let null in alone.
    expect(allowNull({ anyOf, maxLength: 3 })).toEqual({ anyOf: [{ anyOf, maxLength: 3 }, { type: 'null' }] });
  });

  it('accepts null next to a schema that cannot list it, with the annotations outside', () => {
    expect(allowNull({ $ref: '#/$defs/User', description: 'The author', title: 'Author' })).toEqual({
      description: 'The author',
      title: 'Author',
      anyOf: [{ $ref: '#/$defs/User' }, { type: 'null' }],
    });
    expect(allowNull({ type: 'string', not: { const: 'x' } })).toEqual({
      anyOf: [{ type: 'string', not: { const: 'x' } }, { type: 'null' }],
    });
    expect(allowNull({ enum: ['a'], const: 'a' })).toEqual({ anyOf: [{ enum: ['a'], const: 'a' }, { type: 'null' }] });
  });
});
