/* Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import { checkClass } from '../utils/check-class.util.js';
import { ValidationTypes } from '../constants/validation-types.constant.js';
import type { AnyClass } from '../interfaces/class-constructor.type.js';
import { usedConstraintClassOf } from '../metadata/constraint-class.js';
import { getMetadataStorage, type MetadataStorage } from '../metadata/metadata-storage.js';
import { checksValue } from '../metadata/rule-kinds.js';
import { ANY_OF, itemRulesOf, VALIDATE_EACH } from '../metadata/rule-lists.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import { unknownTransformerShape } from '../utils/transformer-shape.util.js';
import { ClassDefaults, type DefaultValue } from './class-defaults.js';
import { defaultConverters } from './constants/default-converters.constant.js';
import { DecoratorSchemas } from './decorator-schemas.js';
import type { ClassTransformerMetadataStorage } from './interfaces/class-transformer.interface.js';
import type {
  DecoratorSchema,
  JsonSchema,
  JsonSchemaOptions,
  SchemaConverterContext,
  SchemaConverters,
} from './interfaces/json-schema.interface.js';
import { acceptsNull, propertyRefuses, refuses, skipsNull } from './utils/absent-values.util.js';
import { builtInSchema } from './utils/built-in-types.util.js';
import { type CollectionKind, collectionSchema, propertyKind } from './utils/declared-type.util.js';
import { discriminatorSchema, ownNameSchema } from './utils/discriminator-schema.util.js';
import { allowNull, clone, intersect, override } from './utils/merge.util.js';
import { type PlacedProperty, placeProperties } from './utils/plain-places.util.js';

const DEFAULT_REF_PREFIX = '#/$defs/';

/** The names of the rules that hold a number to a limit. */
const LIMITS: ReadonlySet<string | undefined> = new Set(['min', 'max', 'isPositive', 'isNegative', 'isDivisibleBy']);

/** The numbers that class-transformer gives to its transformations: `plainToInstance` and `instanceToPlain`. */
const TRANSFORMATION_TYPES = { input: 0, output: 1 } as const;

type ResolvedOptions = JsonSchemaOptions &
  Required<Pick<JsonSchemaOptions, 'refPointerPrefix' | 'schemaNameField' | 'direction'>>;

type PlainPlace = Pick<PlacedProperty, 'path'> & {
  /** Whether the property may be missing from a plain object that class-transformer writes. */
  readonly conditional: boolean;
};

/** What decides the schema of the value of a property, besides the rules. */
interface PropertyValue {
  /** The declared collection, which chooses the schema of the items of `each: true`. */
  readonly kind: CollectionKind | 'value' | undefined;
  /** Whether the value may be null, as the options say; undefined when its conditions decide. */
  readonly nullable: boolean | undefined;
}

/**
 * The rules of a list, without the `@ValidateNested()` next to an `@IsInstance()` that names the class of the object:
 * the class that the property declares is not the one of this list.
 */
function describedRules(rules: readonly ValidationMetadata[]): readonly ValidationMetadata[] {
  const isNamed = (nested: ValidationMetadata): boolean =>
    rules.some(rule => rule.name === 'isInstance' && rule.each === nested.each);
  return rules.filter(rule => rule.type !== ValidationTypes.NESTED_VALIDATION || !isNamed(rule));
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
 * learns: the names of the classes, the classes still to describe, their defaults and the `@JSONSchema` schemas it has
 * read.
 */
class SchemaGenerator {
  readonly #options: ResolvedOptions;
  readonly #storage: MetadataStorage = getMetadataStorage();
  readonly #converters: SchemaConverters;
  readonly #decorators = new DecoratorSchemas();
  readonly #defaults = new ClassDefaults();
  readonly #names = new Map<AnyClass, string>();
  readonly #classesByName = new Map<string, AnyClass>();
  readonly #queue: AnyClass[] = [];
  readonly #queued = new Set<AnyClass>();
  /** The classes whose schema is being made, which an inline schema must reference instead of repeating. */
  readonly #building = new Set<AnyClass>();
  /** Whether the generation describes every class of the storage, which the classes option would limit. */
  readonly #describesStorage: boolean;

  constructor(options: JsonSchemaOptions, describesStorage = false) {
    const storage: Partial<ClassTransformerMetadataStorage> | undefined = options.classTransformerMetadataStorage;
    // The storage of class-transformer 1.x: read as this one, it would leave out what its decorators say.
    if (storage !== undefined && typeof storage.findPlainPlace !== 'function') throw unknownTransformerShape();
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
      let schema = this.#classSchema(target);
      for (const decoratorSchema of this.#decorators.classSchemas(target)) {
        schema = this.#apply(decoratorSchema, schema, target.name);
      }
      return schema;
    } finally {
      this.#building.delete(target);
    }
  }

  /**
   * The schema of the objects of a class. When its discriminator names other classes, that is one of theirs; when it
   * names the class alone, that of the class, with the name.
   */
  #classSchema(target: AnyClass): JsonSchema {
    const discriminator = this.#options.classTransformerMetadataStorage?.findDiscriminator(target);
    const own = (): JsonSchema => this.#objectSchema(target);
    if (discriminator === undefined) return own();
    const { subTypes, fallback } = discriminator;
    const classes = [...subTypes.map(({ value }) => value), ...(fallback === undefined ? [] : [fallback])];
    if (classes.some(cls => cls !== target)) {
      return discriminatorSchema(discriminator, cls => (cls === target ? own() : this.#schemaOf(cls)));
    }
    // Where the class is its own fallback too, any name will do. A class that its discriminator does not list has none.
    if (fallback !== undefined || subTypes.length === 0) return own();
    return intersect(own(), ownNameSchema(discriminator, this.#options.direction === 'output'));
  }

  #objectSchema(target: AnyClass): JsonSchema {
    const { always = false, strictGroups = false, groups, direction } = this.#options;
    const rules = this.#storage.getTargetValidationMetadatas(target, always, strictGroups, groups);
    // The storage lists the rules of the class itself first, then those of its ancestors from the root down. The
    // properties of the ancestors come first here.
    const inherited = rules.filter(rule => rule.target !== target);
    const own = rules.filter(rule => rule.target === target);
    const placed: PlacedProperty[] = [];
    for (const [property, propertyRules] of this.#storage.groupByPropertyName([...inherited, ...own])) {
      const place = this.#placeOf(target, property);
      if (place === undefined) continue;
      const mayBeLeftOut = direction === 'output' && this.#mayBeLeftOut(propertyRules, place);
      const initial =
        direction === 'input' ? this.#defaults.find(target, property, propertyRules, this.#options) : undefined;
      // A body without the property leaves it the value of a new instance, which then decides, rather than undefined.
      const isNeeded =
        !mayBeLeftOut && !(initial?.isValid ?? !propertyRefuses(undefined, propertyRules, this.#options));
      const stated = initial?.isValid === true ? initial.value : undefined;
      const schema = this.#propertySchema(target, property, propertyRules, isNeeded, stated);
      // A default that @JSONSchema() states is one that the application gives to a missing value.
      const required = isNeeded && (direction === 'output' || schema.default === undefined);
      const isNamedByPolicy = this.#isNamedByPolicy(target, property);
      placed.push({ property, path: place.path, isNamedByPolicy, schema, required, mayBeLeftOut });
    }
    return { type: 'object', ...placeProperties(target, placed, direction) };
  }

  /** Where a property is in the plain objects described; undefined when class-transformer leaves it out. */
  #placeOf(
    target: AnyClass,
    propertyName: string,
    options = this.#options.classTransformerOptions,
  ): PlainPlace | undefined {
    const { classTransformerMetadataStorage: storage, direction } = this.#options;
    if (storage === undefined) {
      return { path: [options?.namingPolicy?.toPlain(propertyName) ?? propertyName], conditional: false };
    }
    return storage.findPlainPlace(target, propertyName, TRANSFORMATION_TYPES[direction], options);
  }

  /**
   * Whether the naming policy gives a property its name, rather than a decorator: without the policy, it has its own. The
   * storage of class-transformer cannot tell that two of them take one name when it has a decorator of neither.
   */
  #isNamedByPolicy(target: AnyClass, propertyName: string): boolean {
    const { namingPolicy, ...options } = this.#options.classTransformerOptions ?? {};
    if (namingPolicy === undefined) return false;
    const path = this.#placeOf(target, propertyName, options)?.path ?? [propertyName];
    return path.length === 1 && path[0] === propertyName;
  }

  /**
   * Whether class-transformer may leave a property out of the objects that it writes, though its rules accept the
   * object: by a condition of `@Exclude()`, or because it is null.
   */
  #mayBeLeftOut(rules: readonly ValidationMetadata[], { conditional }: PlainPlace): boolean {
    if (conditional) return true;
    const leavesNullOut = this.#options.classTransformerOptions?.exposeNullFields === false;
    return leavesNullOut && !propertyRefuses(null, rules, this.#options);
  }

  /** Whether the options let a property be null, or never do; undefined when its conditions decide. */
  #nullableByOptions(rules: readonly ValidationMetadata[], required: boolean): boolean | undefined {
    const { direction, classTransformerOptions } = this.#options;
    // class-transformer then writes no null, and takes one that it reads for a missing value.
    if (classTransformerOptions?.exposeNullFields === false) return direction === 'input' && !required;
    return skipsNull(rules, this.#options) ? true : undefined;
  }

  #propertySchema(
    target: AnyClass,
    propertyName: string,
    rules: readonly ValidationMetadata[],
    required: boolean,
    initial: DefaultValue | undefined,
  ): JsonSchema {
    const value: PropertyValue = {
      kind: propertyKind(this.#options, target, propertyName),
      nullable: this.#nullableByOptions(rules, required),
    };
    const context: SchemaConverterContext = {
      target,
      schemaOf: type => this.#schemaOf(type),
      listsOf: rule => this.#listsOf(context, rule, value),
    };
    let schema = this.#valueSchema(context, rules, value);
    if (initial !== undefined) schema = { ...schema, default: clone(initial) };
    for (const decoratorSchema of this.#decorators.propertySchemas(target, propertyName)) {
      schema = this.#apply(decoratorSchema, schema, `${target.name}.${propertyName}`);
    }
    return schema;
  }

  /**
   * The schema of a value, a property or an item of a collection: that of the rules about it, joined, and of its items
   * when rules with `each` describe them.
   *
   * @param property - What decides the schema of the value of a property; undefined for an item, whose rules reach their
   * converters with `each: true`.
   */
  #valueSchema(
    context: SchemaConverterContext,
    rules: readonly ValidationMetadata[],
    property?: PropertyValue,
  ): JsonSchema {
    const { kind = 'value', nullable } = property ?? {};
    let schema: JsonSchema = {};
    const isBigInt = rules.some(rule => !rule.each && rule.name === 'isBigInt');
    // JSON carries a bigint as a string, about which the limits of a number say nothing.
    const own = rules.filter(rule => !rule.each && !(isBigInt && LIMITS.has(rule.name)));
    for (const rule of own) {
      const fragment = this.#convert(context, property === undefined ? { ...rule, each: true } : rule);
      if (fragment !== undefined) schema = intersect(schema, fragment);
    }
    for (const each of [true, 'record'] as const) {
      const ofItems = rules.filter(rule => rule.each === each);
      // Rules that check nothing, such as conditions without a rule to skip, ask for no collection.
      if (!ofItems.some(checksValue)) continue;
      const collection = each === 'record' ? each : kind === 'value' ? 'array' : kind;
      schema = intersect(schema, collectionSchema(collection, this.#valueSchema(context, this.#itemRules(ofItems))));
    }
    return (nullable ?? acceptsNull(own)) ? allowNull(schema) : schema;
  }

  /**
   * The rules of the items of a collection, as rules about one item. Those that `@ValidateEach()` holds join the others,
   * as they do in the validation: its conditions skip them all. An application may convert the rule of
   * `@ValidateEach()` itself, which then stays whole.
   */
  #itemRules(rules: readonly ValidationMetadata[]): readonly ValidationMetadata[] {
    const isWhole = this.#converters[VALIDATE_EACH] !== defaultConverters[VALIDATE_EACH];
    return rules.flatMap(rule => {
      const listed = isWhole ? undefined : itemRulesOf(rule);
      return listed === undefined ? [{ ...rule, each: false }] : describedRules(listed);
    });
  }

  /**
   * The lists of a rule made of them, for its converter. The alternatives of `@AnyOf()` are about the value of the rule,
   * and the lists of the others about items.
   */
  #listsOf(
    context: SchemaConverterContext,
    rule: ValidationMetadata,
    property: PropertyValue,
  ): ReturnType<SchemaConverterContext['listsOf']> {
    // The options that let the property be null skip all its rules: they add nothing to one alternative.
    const nullable = property.nullable === false ? false : undefined;
    const value = rule.name === ANY_OF && !rule.each ? { ...property, nullable } : undefined;
    return (rule.rules ?? []).map(list => ({
      schema: this.#valueSchema(context, describedRules(list), value),
      required: refuses(undefined, list, this.#options),
    }));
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
    const builtIn = builtInSchema(type);
    if (builtIn) return builtIn;
    const target = type as AnyClass;
    if (this.#options.inline === true && !this.#building.has(target)) return this.build(target);
    const name = this.nameOf(target);
    this.enqueue(target);
    const prefix = this.#options.refPointerPrefix;
    if (typeof prefix === 'function') return { $ref: prefix(name) };
    return { $ref: prefix + (prefix.includes('#') ? pointerTo(name) : encodeURIComponent(name)) };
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
    for (const target of options.classes) generator.enqueue(checkClass('validationMetadatasToSchemas', target));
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
  checkClass('targetConstructorToSchema', target);
  const generator = new SchemaGenerator(options);
  const schema: JsonSchema = { $schema: DIALECT, ...generator.build(target) };
  if (!generator.bundlesDefinitions) return schema;
  const definitions = generator.drain();
  if (definitions.size === 0) return schema;
  const existing = typeof schema.$defs === 'object' ? Object.entries(schema.$defs) : [];
  return { ...schema, $defs: Object.fromEntries([...existing, ...definitions]) };
}
