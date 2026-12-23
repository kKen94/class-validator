/* Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { AnyClass } from '../interfaces/class-constructor.type.js';
import { usedConstraintClassOf } from '../metadata/constraint-class.js';
import { getMetadataStorage, type MetadataStorage } from '../metadata/metadata-storage.js';
import { checksValue, requiresValue } from '../metadata/rule-kinds.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import { ValidationTypes } from '../constants/validation-types.constant.js';
import { defaultConverters } from './constants/default-converters.constant.js';
import { type CollectionKind, collectionSchema, propertyKind } from './utils/declared-type.util.js';
import { DecoratorSchemas } from './decorator-schemas.js';
import { allowNull, clone, intersect, override } from './utils/merge.util.js';
import { type PlacedProperty, placeProperties } from './utils/plain-places.util.js';
import type {
  ClassTransformerDirectionOptions,
  DecoratorSchema,
  JsonSchema,
  JsonSchemaOptions,
  SchemaConverterContext,
  SchemaConverters,
} from './interfaces/json-schema.interface.js';

const DEFAULT_REF_PREFIX = '#/$defs/';

/** The names of the rules that hold a number to a limit. */
const LIMITS: ReadonlySet<string | undefined> = new Set(['min', 'max', 'isPositive', 'isNegative', 'isDivisibleBy']);

type ResolvedOptions = JsonSchemaOptions &
  Required<Pick<JsonSchemaOptions, 'refPointerPrefix' | 'schemaNameField' | 'direction'>>;

function isSubclassOf(type: AnyClass, base: AnyClass): boolean {
  return type === base || (type.prototype as unknown) instanceof base;
}

/**
 * The schema of a built-in type, which is never referenced: its values have a JSON shape of their own, or none.
 */
function builtInSchema(type: AnyClass): JsonSchema | undefined {
  if (type === String) return { type: 'string' };
  if (type === Number) return { type: 'number' };
  if (type === Boolean) return { type: 'boolean' };
  if (type === Object) return { type: 'object' };
  if (isSubclassOf(type, Array)) return { type: 'array' };
  if (isSubclassOf(type, Set)) return { type: 'array', uniqueItems: true };
  if (isSubclassOf(type, Map)) return { type: 'object' };
  if (isSubclassOf(type, Date)) return { type: 'string', format: 'date-time' };
  // Promise, RegExp, the typed arrays and the other globals: a promise is described by the rules of its value.
  if (Reflect.get(globalThis, type.name) === type) return {};
  return undefined;
}

/**
 * The rules grouped by property, the properties of the ancestors first, from the root of the hierarchy down. The
 * storage lists the rules of the class itself first, then those of its ancestors from the root down.
 */
function byProperty(target: AnyClass, rules: ValidationMetadata[]): Map<string, ValidationMetadata[]> {
  const inherited = rules.filter(rule => rule.target !== target);
  const own = rules.filter(rule => rule.target === target);
  const grouped = new Map<string, ValidationMetadata[]>();
  for (const rule of [...inherited, ...own]) {
    const list = grouped.get(rule.propertyName);
    if (list) list.push(rule);
    else grouped.set(rule.propertyName, [rule]);
  }
  return grouped;
}

/**
 * Whether a missing value fails one of the rules. `@ValidatePromise` and `@Allow` accept it, and so do the rules that
 * `@IsOptional`, `@IsUndefinable`, `@ValidateIf`, `@AllowIf` or a `validateIf` option may skip. `@IsNullable` skips them
 * only for null, and a condition with `each` is about the items.
 */
function isRequired(rules: readonly ValidationMetadata[], options: JsonSchemaOptions): boolean {
  const own = rules.filter(rule => !rule.each);
  if (own.some(rule => rule.type === ValidationTypes.CONDITIONAL_VALIDATION && rule.name !== 'isNullable')) {
    return false;
  }
  if (own.some(rule => rule.type === ValidationTypes.IS_DEFINED && !rule.validateIf)) return true;
  // With skipMissingProperties, only @IsDefined runs on a missing value.
  if (options.skipMissingProperties === true) return false;
  return rules.some(rule => failsOnUndefined(rule, options));
}

function failsOnUndefined(rule: ValidationMetadata, options: JsonSchemaOptions): boolean {
  if (rule.validateIf) return false;
  // A nested object must be there, and so must a collection whose items have rules.
  if (rule.each) return checksValue(rule) && requiresValue(rule, options);
  if (rule.type === ValidationTypes.NESTED_VALIDATION) return requiresValue(rule, options);
  if (rule.type !== ValidationTypes.CUSTOM_VALIDATION) return false;
  const [first] = rule.constraints;
  switch (rule.name) {
    case 'isEmpty':
      return false;
    case 'equals':
      return first !== undefined;
    case 'notEquals':
      return first === undefined;
    case 'isIn':
      return !(Array.isArray(first) && first.includes(undefined));
    case 'isNotIn':
      return Array.isArray(first) && first.includes(undefined);
    default:
      return true;
  }
}

/**
 * Whether a value may be null: `@IsOptional()` and `@IsNullable()` skip every rule then, and so does
 * `skipMissingProperties` for a property, except for `@IsDefined()`.
 *
 * @param rules - The rules about the value itself, without those about its items.
 */
function acceptsNull(rules: readonly ValidationMetadata[], skipsMissing: boolean): boolean {
  const skipsNull = (rule: ValidationMetadata): boolean =>
    rule.type === ValidationTypes.CONDITIONAL_VALIDATION && (rule.name === 'isOptional' || rule.name === 'isNullable');
  return rules.some(skipsNull) || (skipsMissing && !rules.some(rule => rule.type === ValidationTypes.IS_DEFINED));
}

/** Whether `@Exclude` or `@Expose` with `toClassOnly` or `toPlainOnly` applies in the direction of the schema. */
function appliesTo(options: ClassTransformerDirectionOptions | undefined, direction: 'input' | 'output'): boolean {
  const toClassOnly = options?.toClassOnly === true;
  const toPlainOnly = options?.toPlainOnly === true;
  if (toClassOnly === toPlainOnly) return true;
  return toClassOnly ? direction === 'input' : direction === 'output';
}

/**
 * The nearest `@Exclude` or `@Expose` of a property that applies in the direction of the schema, as class-transformer
 * takes it in that direction. The storage finds the nearest one of the class or of its ancestors, whatever its
 * direction: when that one does not apply, an ancestor further up may hold one that does.
 *
 * @param find - Finds the nearest decorator of the property, from a class up.
 */
function applyingIn<T extends { options?: ClassTransformerDirectionOptions }>(
  find: (target: AnyClass) => T | undefined,
  target: AnyClass,
  direction: 'input' | 'output',
): T | undefined {
  for (
    let current: unknown = target;
    typeof current === 'function' && (current as { prototype?: unknown }).prototype !== undefined;
    current = Object.getPrototypeOf(current)
  ) {
    const found = find(current as AnyClass);
    if (found === undefined) return undefined;
    if (appliesTo(found.options, direction)) return found;
  }
  return undefined;
}

/**
 * A name as the fragment of a `$ref`: escaped as a JSON Pointer, then percent-encoded where a URI needs it.
 */
function pointerTo(name: string): string {
  return name
    .replace(/~/g, '~0')
    .replace(/\//g, '~1')
    .replace(/[^\w\-.~!$&'()*+,;=:@/?]/gu, character => encodeURIComponent(character));
}

/**
 * Makes the schemas of one call. It resolves the metadata storage and the converters once, and keeps what the call
 * learns: the names of the classes, the classes still to describe and the `@JSONSchema` schemas it has read.
 */
class SchemaGenerator {
  readonly #options: ResolvedOptions;
  readonly #storage: MetadataStorage = getMetadataStorage();
  readonly #converters: SchemaConverters;
  readonly #decorators = new DecoratorSchemas();
  readonly #names = new Map<AnyClass, string>();
  readonly #classesByName = new Map<string, AnyClass>();
  readonly #queue: AnyClass[] = [];
  readonly #queued = new Set<AnyClass>();
  /** The classes whose schema is being made, which an inline schema must reference instead of repeating. */
  readonly #building = new Set<AnyClass>();
  /** Whether the generation describes every class of the storage, which the classes option would limit. */
  readonly #describesStorage: boolean;

  constructor(options: JsonSchemaOptions, describesStorage = false) {
    this.#describesStorage = describesStorage;
    this.#options = {
      ...options,
      refPointerPrefix: options.refPointerPrefix ?? DEFAULT_REF_PREFIX,
      schemaNameField: options.schemaNameField ?? 'name',
      direction: options.direction ?? 'input',
    };
    this.#converters = Object.assign(
      Object.create(null) as SchemaConverters,
      defaultConverters,
      options.additionalConverters,
    );
  }

  /** Whether the `$ref`s point into the `$defs` of the schema, which can then bundle the schemas they reference. */
  get bundlesDefinitions(): boolean {
    return this.#options.refPointerPrefix === DEFAULT_REF_PREFIX;
  }

  /** The name a class has by schemaNameField or by itself, without checking it. */
  schemaName(target: AnyClass): string {
    const field = this.#options.schemaNameField;
    const value: unknown = Object.hasOwn(target, field) ? Reflect.get(target, field) : undefined;
    return typeof value === 'string' && value !== '' ? value : target.name;
  }

  /** The name of the schema of a class, which must not be empty or be the name of another class. */
  nameOf(target: AnyClass): string {
    const known = this.#names.get(target);
    if (known !== undefined) return known;
    const name = this.schemaName(target);
    const field = this.#options.schemaNameField;
    if (name === '') {
      throw new TypeError(
        `A class without a name cannot have a schema of its own: give it a name, or a static ${field} property.`,
      );
    }
    if (this.#classesByName.has(name)) {
      // Without the classes option, every class of the storage is described, such as the classes that helpers make
      // and name alike: listing the classes to describe leaves the others out.
      const hint = this.#describesStorage ? ', or pass the classes to describe in the classes option' : '';
      throw new TypeError(
        `Two classes are named ${name}, and the name of a schema must be unique: rename one of them, or give it a ` +
          `static property with another name and pass that property as the schemaNameField option${hint}.`,
      );
    }
    this.#names.set(target, name);
    this.#classesByName.set(name, target);
    return name;
  }

  enqueue(target: AnyClass): void {
    if (this.#queued.has(target)) return;
    this.#queued.add(target);
    this.#queue.push(target);
  }

  /** Makes the schemas of the queued classes, and of the classes they reference, by name. */
  drain(): Map<string, JsonSchema> {
    const schemas = new Map<string, JsonSchema>();
    // The iteration also reaches the classes that the schemas made here add to the queue.
    for (const target of this.#queue) schemas.set(this.nameOf(target), this.build(target));
    return schemas;
  }

  /** The schema of a class, from its own and its inherited rules and its own class `@JSONSchema`. */
  build(target: AnyClass): JsonSchema {
    this.#building.add(target);
    try {
      const { always = false, strictGroups = false, groups } = this.#options;
      const rules = this.#storage.getTargetValidationMetadatas(target, always, strictGroups, groups);
      const context: SchemaConverterContext = { target, schemaOf: type => this.#schemaOf(type) };
      const placed: PlacedProperty[] = [];
      for (const [property, propertyRules] of byProperty(target, rules)) {
        const place = this.#plainPlace(target, property);
        if (place === undefined) continue;
        const schema = this.#propertySchema(context, property, propertyRules);
        placed.push({ property, place, schema, required: isRequired(propertyRules, this.#options) });
      }
      const uniqueNames = this.#options.namingPolicy !== undefined;
      let schema: JsonSchema = { type: 'object', ...placeProperties(target, placed, uniqueNames) };
      for (const decoratorSchema of this.#decorators.classSchemas(target)) {
        schema = this.#apply(decoratorSchema, schema, target.name);
      }
      return schema;
    } finally {
      this.#building.delete(target);
    }
  }

  #propertySchema(context: SchemaConverterContext, propertyName: string, rules: ValidationMetadata[]): JsonSchema {
    const kind = propertyKind(this.#options, context.target, propertyName);
    let schema = this.#valueSchema(context, rules, false, kind);
    for (const decoratorSchema of this.#decorators.propertySchemas(context.target, propertyName)) {
      schema = this.#apply(decoratorSchema, schema, `${context.target.name}.${propertyName}`);
    }
    return schema;
  }

  /**
   * The schema of a value, a property or an item of a collection: that of the rules about it, joined, and of its items
   * when rules with `each` describe them.
   *
   * @param isItem - Whether the value is an item: its rules then reach their converters with `each: true`.
   * @param kind - The declared collection of a property, which chooses the schema of the items of `each: true`.
   */
  #valueSchema(
    context: SchemaConverterContext,
    rules: readonly ValidationMetadata[],
    isItem: boolean,
    kind: CollectionKind | 'value' = 'value',
  ): JsonSchema {
    let schema: JsonSchema = {};
    const isBigInt = rules.some(rule => !rule.each && rule.name === 'isBigInt');
    // JSON carries a bigint as a string, about which the limits of a number say nothing.
    const own = rules.filter(rule => !rule.each && !(isBigInt && LIMITS.has(rule.name)));
    for (const rule of own) {
      const fragment = this.#convert(context, isItem ? { ...rule, each: true } : rule);
      if (fragment !== undefined) schema = intersect(schema, fragment);
    }
    for (const each of [true, 'record'] as const) {
      const ofItems = rules.filter(rule => rule.each === each);
      // Rules that check nothing, such as conditions without a rule to skip, ask for no collection.
      if (!ofItems.some(checksValue)) continue;
      const items = ofItems.map(rule => ({ ...rule, each: false }));
      const collection = each === 'record' ? each : kind === 'value' ? 'array' : kind;
      schema = intersect(schema, collectionSchema(collection, this.#valueSchema(context, items, true)));
    }
    // The skip options are about properties, never about items.
    return acceptsNull(own, !isItem && this.#options.skipMissingProperties === true) ? allowNull(schema) : schema;
  }

  /**
   * The schema of the values a rule accepts. The converter is looked up by the name of the rule, then by the name of
   * its constraint class, then by its type: a custom rule without a converter of its own gets the one of custom
   * validation, which reads the declared type.
   */
  #convert(context: SchemaConverterContext, rule: ValidationMetadata): JsonSchema | undefined {
    const constraintClass = usedConstraintClassOf(rule);
    const constraintName = constraintClass && this.#storage.getTargetValidatorConstraints(constraintClass)[0]?.name;
    const key = [rule.name, constraintName].find(name => name !== undefined && name in this.#converters) ?? rule.type;
    const converter = this.#converters[key];
    let schema: JsonSchema | undefined;
    try {
      schema = typeof converter === 'function' ? converter(rule, this.#options, context) : converter;
    } catch (error) {
      throw new Error(`The ${key} converter failed on ${context.target.name}.${rule.propertyName}.`, { cause: error });
    }
    return schema === undefined ? undefined : clone(schema);
  }

  #schemaOf(type: unknown): JsonSchema {
    if (typeof type !== 'function') return {};
    const target = type as AnyClass;
    const builtIn = builtInSchema(target);
    if (builtIn) return builtIn;
    if (this.#options.inline === true && !this.#building.has(target)) return this.build(target);
    const name = this.nameOf(target);
    this.enqueue(target);
    const prefix = this.#options.refPointerPrefix;
    if (typeof prefix === 'function') return { $ref: prefix(name) };
    return { $ref: prefix + (prefix.includes('#') ? pointerTo(name) : encodeURIComponent(name)) };
  }

  /**
   * The keys that lead to the value of a property in the plain object: the path of `@Expose({ path })`, else its name,
   * which `@Expose({ name })` or the naming policy gives. Undefined when class-transformer leaves it out.
   */
  #plainPlace(target: AnyClass, propertyName: string): readonly string[] | undefined {
    const { classTransformerMetadataStorage: storage, direction, namingPolicy } = this.#options;
    let exposeOptions: { name?: string; path?: readonly string[] } | undefined;
    if (storage !== undefined) {
      const expose = applyingIn(cls => storage.findExposeMetadata(cls, propertyName), target, direction);
      if (expose === undefined && storage.getStrategy(target) === 'excludeAll') return undefined;
      // class-transformer leaves a property out in a direction where any class of the hierarchy excludes it.
      if (applyingIn(cls => storage.findExcludeMetadata(cls, propertyName), target, direction)) return undefined;
      exposeOptions = expose?.options;
    }
    const { name, path } = exposeOptions ?? {};
    if (path !== undefined && path.length > 0) return [...path];
    if (name !== undefined && name !== '') return [name];
    return [namingPolicy ? namingPolicy.toPlain(propertyName) : propertyName];
  }

  #apply(decoratorSchema: DecoratorSchema, schema: JsonSchema, where: string): JsonSchema {
    if (typeof decoratorSchema !== 'function') return override(schema, decoratorSchema);
    let result: JsonSchema;
    try {
      result = decoratorSchema(clone(schema), this.#options);
    } catch (error) {
      throw new Error(`The @JSONSchema() function of ${where} failed.`, { cause: error });
    }
    return clone(result);
  }
}

/**
 * The schemas of classes, keyed by schema name, for the `$defs` of a JSON Schema or the `components.schemas` of
 * OpenAPI 3.1. They describe the classes of the `classes` option and every class those reference through
 * `@ValidateNested`, `@Type` or `@IsInstance`. Without that option they describe the classes the metadata storage
 * knows, and their references: with standard decorators, the storage learns a class only when it is first validated
 * or described, so pass the classes.
 */
export function validationMetadatasToSchemas(options: JsonSchemaOptions = {}): Record<string, JsonSchema> {
  const generator = new SchemaGenerator(options, options.classes === undefined);
  if (options.classes) {
    for (const target of options.classes) generator.enqueue(target);
  } else {
    // An anonymous class, such as a mixin, cannot be referenced: its subclasses describe its rules.
    for (const target of getMetadataStorage().getTargets()) {
      if (generator.schemaName(target) !== '') generator.enqueue(target);
    }
  }
  return Object.fromEntries(generator.drain());
}

/** The dialect that a schema of `targetConstructorToSchema` declares. */
const DIALECT = 'https://json-schema.org/draft/2020-12/schema';

/**
 * The schema of one class, from its own and its inherited rules, as a document of its own: it declares its dialect,
 * JSON Schema 2020-12, in `$schema`, unless a `@JSONSchema` of the class sets another. With the default
 * refPointerPrefix, the schemas of the classes it references are bundled in its `$defs`; with another prefix, generate
 * them with `validationMetadatasToSchemas`, whose schemas are parts of a document and declare no dialect.
 */
export function targetConstructorToSchema(target: AnyClass, options: JsonSchemaOptions = {}): JsonSchema {
  const generator = new SchemaGenerator(options);
  const schema: JsonSchema = { $schema: DIALECT, ...generator.build(target) };
  if (!generator.bundlesDefinitions) return schema;
  const definitions = generator.drain();
  if (definitions.size === 0) return schema;
  const existing = typeof schema.$defs === 'object' ? Object.entries(schema.$defs) : [];
  return { ...schema, $defs: Object.fromEntries([...existing, ...definitions]) };
}
