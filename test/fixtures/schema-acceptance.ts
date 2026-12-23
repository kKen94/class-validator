import type { JsonSchema } from '../../src/json-schema';

type Schema = JsonSchema | boolean;

/** What a keyword needs besides its own argument. */
interface Place {
  /** The schema that holds the keyword. */
  readonly schema: JsonSchema;
  /** The schema that the references are looked up in. */
  readonly root: JsonSchema;
}

const typeOf = (value: unknown): string => {
  if (value === null) return 'null';
  return Array.isArray(value) ? 'array' : typeof value;
};
const isObject = (value: unknown): value is Record<string, unknown> => typeOf(value) === 'object';

/** The keywords that refuse no value by themselves: `discriminator` only tells a reader which alternative to take. */
const ANNOTATIONS: ReadonlySet<string> = new Set(['$schema', '$defs', 'title', 'description', 'discriminator']);

/** Whether a value meets a keyword, which looks only at the values of its own type. */
const CHECKS: Record<string, (argument: never, value: unknown, place: Place) => boolean> = {
  $ref: (reference: string, value, { root }) => {
    const referenced = root.$defs?.[reference.replace('#/$defs/', '')];
    if (referenced === undefined) throw new Error(`Nothing at ${reference}.`);
    return meets(referenced, value, root);
  },
  type: (types: string | string[], value) =>
    [types].flat().some(type => type === typeOf(value) || (type === 'integer' && Number.isInteger(value))),
  // The generator writes only primitive values here.
  const: (expected: unknown, value) => value === expected,
  enum: (values: unknown[], value) => values.includes(value),
  minimum: (least: number, value) => typeof value !== 'number' || value >= least,
  minLength: (least: number, value) => typeof value !== 'string' || value.length >= least,
  maxLength: (most: number, value) => typeof value !== 'string' || value.length <= most,
  minItems: (least: number, value) => !Array.isArray(value) || value.length >= least,
  maxItems: (most: number, value) => !Array.isArray(value) || value.length <= most,
  prefixItems: (positions: Schema[], value, { root }) =>
    !Array.isArray(value) ||
    positions.slice(0, value.length).every((schema, index) => meets(schema, value[index], root)),
  items: (schema: Schema, value, { schema: { prefixItems = [] }, root }) =>
    !Array.isArray(value) || value.slice(prefixItems.length).every(item => meets(schema, item, root)),
  required: (names: string[], value) => !isObject(value) || names.every(name => Object.hasOwn(value, name)),
  properties: (schemas: Record<string, Schema>, value, { root }) =>
    !isObject(value) ||
    Object.entries(schemas).every(([name, schema]) => !Object.hasOwn(value, name) || meets(schema, value[name], root)),
  additionalProperties: (schema: Schema, value, { schema: { properties = {} }, root }) =>
    !isObject(value) ||
    Object.entries(value).every(([name, item]) => Object.hasOwn(properties, name) || meets(schema, item, root)),
  allOf: (schemas: Schema[], value, { root }) => schemas.every(schema => meets(schema, value, root)),
  anyOf: (schemas: Schema[], value, { root }) => schemas.some(schema => meets(schema, value, root)),
  oneOf: (schemas: Schema[], value, { root }) => schemas.filter(schema => meets(schema, value, root)).length === 1,
  not: (schema: Schema, value, { root }) => !meets(schema, value, root),
};

/**
 * Whether a JSON value meets a schema, by draft 2020-12, for the keywords that the tests of the schemas need. It throws on
 * any other one, so that a keyword cannot go unchecked.
 *
 * @param root - The schema that the references are looked up in, when it is not the schema itself.
 */
export function meets(schema: Schema, value: unknown, root?: JsonSchema): boolean {
  if (typeof schema === 'boolean') return schema;
  return Object.entries(schema).every(([keyword, argument]) => {
    if (ANNOTATIONS.has(keyword)) return true;
    const check = CHECKS[keyword];
    if (check === undefined) throw new Error(`The keyword ${keyword} has no check.`);
    return check(argument as never, value, { schema, root: root ?? schema });
  });
}
