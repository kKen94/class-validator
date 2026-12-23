import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { DecoratorSchemas } from '../../json-schema/decorator-schemas.js';
import { SCHEMAS } from '../../json-schema/decorators/json-schema.decorator.js';
import type { SchemaEntry } from '../../json-schema/interfaces/decorator-schemas.interface.js';
import { getMetadataStorage } from '../../metadata/metadata-storage.js';
import { defineDecoratorMetadata, ENTRIES, type StandardEntry } from '../../metadata/standard-metadata.js';
import type { ValidationMetadata } from '../../metadata/validation-metadata.js';
import type { ClassTransformerEntry } from '../interfaces/class-transformer-data.interface.js';
import type { MappedType } from '../interfaces/mapped-type.interface.js';
import {
  type PropertyTransformerEntries,
  resolveTransformerMetadata,
  TRANSFORMER_ENTRIES,
} from './class-transformer-data.util.js';
import { copyInitialValues, type MappedSource } from './initial-values.util.js';

/** What a mapped type helper makes. */
export interface MappedTypeDefinition {
  /** The call of the helper, which its errors name, such as `IntersectionType(User, Audit)`. */
  readonly helper: string;
  /** The name of the new class. */
  readonly name: string;
  readonly sources: readonly MappedSource[];
  /** The rule that each property with rules gets, which makes them conditional. */
  readonly condition?: (propertyName: string) => StandardEntry;
  /** Whether the rules of `@ValidateObject()` are copied, which only `IntersectionType` keeps. */
  readonly copiesObjectRules: boolean;
}

type ReflectWithMetadata = typeof Reflect & {
  getMetadata?: (metadataKey: string, target: object, propertyKey: string) => unknown;
  defineMetadata?: (metadataKey: string, value: unknown, target: object, propertyKey: string) => void;
};

/**
 * How the prototype chain of a class defines a property: as a getter without a setter, or as a method. Such a property
 * has no value of its own to validate or transform, and a mapped type never copies it.
 */
export function memberOf(cls: AnyClass, property: string): 'getter' | 'method' | undefined {
  for (
    let prototype = cls.prototype as unknown;
    typeof prototype === 'object' && prototype !== null && prototype !== Object.prototype;
    prototype = Object.getPrototypeOf(prototype)
  ) {
    const descriptor = Object.getOwnPropertyDescriptor(prototype, property);
    if (descriptor === undefined) continue;
    if (descriptor.get !== undefined && descriptor.set === undefined) return 'getter';
    return typeof descriptor.value === 'function' ? 'method' : undefined;
  }
  return undefined;
}

/** A rule as the entry of a standard decorator, which every copy of the library reads. */
function entryOf(rule: ValidationMetadata): StandardEntry {
  return {
    type: rule.type,
    name: rule.name,
    propertyName: rule.propertyName,
    constraintCls: rule.constraintCls,
    validator: rule.validator,
    async: rule.async,
    constraints: rule.constraints,
    validationOptions: {
      message: rule.message,
      groups: [...rule.groups],
      always: rule.always,
      each: rule.each,
      context: rule.context,
      validateIf: rule.validateIf,
    },
    rules: rule.rules,
    whitelist: rule.whitelist,
    properties: rule.properties,
    errorProperty: rule.errorProperty,
  };
}

/** The names of one or more classes, as in `A, B and C`. */
function names(classes: readonly AnyClass[]): string {
  const list = classes.map(cls => cls.name);
  const last = String(list.pop());
  return list.length > 0 ? `${list.join(', ')} and ${last}` : last;
}

/**
 * The classes whose rules of a property a condition of another class would skip, and the classes with the conditions. A
 * condition skips every rule of the property, and one with `each` the rules of the items with the same `each`.
 */
function conditionalClasses(
  classes: ReadonlyMap<AnyClass, readonly ValidationMetadata[]>,
  each: ValidationMetadata['each'],
): { conditional: AnyClass[]; all: AnyClass[] } {
  const concerned = [...classes].filter(([, rules]) => !each || rules.some(rule => rule.each === each));
  const isConditional = (rule: ValidationMetadata): boolean =>
    rule.type === ValidationTypes.CONDITIONAL_VALIDATION && rule.each === each;
  return {
    conditional: concerned.filter(([, rules]) => rules.some(isConditional)).map(([cls]) => cls),
    all: concerned.map(([cls]) => cls),
  };
}

/**
 * The rules of each property that the mapped type takes, by class: those of a class run in the order its validation
 * runs them, the inherited ones first. A property with rules in several classes must be conditional in all of them or
 * in none, and so must its items: a condition of one class would skip the rules of the others.
 */
function propertyRules(definition: MappedTypeDefinition): Map<string, Map<AnyClass, ValidationMetadata[]>> {
  const storage = getMetadataStorage();
  const byProperty = new Map<string, Map<AnyClass, ValidationMetadata[]>>();
  for (const { cls, takes } of definition.sources) {
    const grouped = storage.groupByPropertyName(storage.getTargetValidationMetadatas(cls, false, false));
    for (const [property, rules] of Object.entries(grouped)) {
      if (!takes(property)) continue;
      const ordered = [...rules].sort((first, second) => Number(first.target === cls) - Number(second.target === cls));
      const classes = byProperty.get(property) ?? new Map<AnyClass, ValidationMetadata[]>();
      classes.set(cls, ordered);
      byProperty.set(property, classes);
    }
  }
  for (const [property, classes] of byProperty) {
    for (const each of [false, true, 'record'] as const) {
      const { conditional, all } = conditionalClasses(classes, each);
      if (conditional.length === 0 || conditional.length === all.length) continue;
      throw new TypeError(
        `${definition.helper}: ${property} has rules in ${names(all)}, and only ${names(conditional)} ` +
          `${conditional.length > 1 ? 'make' : 'makes'} them conditional, as @IsOptional() and @ValidateIf() do: a ` +
          'condition of one class would skip the rules of the other. Declare it in one class, or derive with PickType ' +
          'or OmitType first.',
      );
    }
  }
  return byProperty;
}

/** The entries of the rules that the mapped type takes, with the condition of each property that has rules. */
function validationEntries(definition: MappedTypeDefinition, rules: ReturnType<typeof propertyRules>): StandardEntry[] {
  const entries: StandardEntry[] = [];
  for (const [property, classes] of rules) {
    for (const list of classes.values()) entries.push(...list.map(entryOf));
    if (definition.condition) entries.push(definition.condition(property));
  }
  if (!definition.copiesObjectRules) return entries;
  const storage = getMetadataStorage();
  for (const { cls } of definition.sources) {
    entries.push(...storage.getTargetObjectValidationMetadatas(cls, false, false).map(entryOf));
  }
  return entries;
}

/** The entries of the `@JSONSchema()` schemas of the properties: the last class that has some for one wins. */
function schemaEntries(sources: readonly MappedSource[]): Map<string, SchemaEntry[]> {
  const decoratorSchemas = new DecoratorSchemas();
  const byProperty = new Map<string, SchemaEntry[]>();
  for (const { cls, takes } of sources) {
    for (const propertyName of decoratorSchemas.propertyNames(cls)) {
      if (!takes(propertyName)) continue;
      const schemas = decoratorSchemas.propertySchemas(cls, propertyName);
      byProperty.set(
        propertyName,
        schemas.map(schema => ({ propertyName, schema })),
      );
    }
  }
  return byProperty;
}

/**
 * The entries of class-transformer of a property, in the order class-transformer reads them: its type, expose, exclude
 * and transforms. A property exposed with a different `@Expose()` in each direction throws: the class of a mapped type
 * holds one `@Expose()` per property, which would then expose it as the source does in one direction only.
 */
function entriesOfProperty(
  helper: string,
  property: string,
  entries: PropertyTransformerEntries,
): ClassTransformerEntry[] {
  const { type, expose, exclude, transforms } = entries;
  if (expose !== undefined && 'splitIn' in expose) {
    throw new TypeError(
      `${helper}: ${expose.splitIn.name} gives ${property} one @Expose() to transform to a class and another to ` +
        'transform to a plain object, and a mapped type can copy only one. Give it one @Expose() for both ' +
        'directions, or leave it out with PickType or OmitType first.',
    );
  }
  return [type, expose, exclude, ...transforms].filter((entry): entry is ClassTransformerEntry => entry !== undefined);
}

/**
 * The entries of class-transformer: for each property and kind, those of the last class that has some, and the class
 * entries of the first class, which give the mapped type its strategy. The classes must agree on the strategy that
 * `@Expose()` or `@Exclude()` on them or on their ancestors gives: a merged strategy would expose a property that one
 * of them hides, or hide one that another exposes.
 */
function transformerEntries(definition: MappedTypeDefinition): {
  byProperty: Map<string, ClassTransformerEntry[]>;
  classEntries: readonly ClassTransformerEntry[];
} {
  const resolved = definition.sources.map(({ cls, takes }) => ({ cls, takes, ...resolveTransformerMetadata(cls) }));
  const [first] = resolved;
  const other = resolved.find(source => source.strategy !== first?.strategy);
  if (first !== undefined && other !== undefined) {
    const [subject, rest] = first.strategy === 'none' ? [other, first] : [first, other];
    const where = subject.strategyFrom === subject.cls ? 'the class' : `its ancestor ${subject.strategyFrom.name}`;
    const what =
      subject.strategy === 'excludeAll'
        ? `excludes its properties by default (@Exclude() on ${where})`
        : `exposes its properties by default (@Expose() on ${where})`;
    throw new TypeError(`${definition.helper}: ${subject.cls.name} ${what} and ${rest.cls.name} does not.`);
  }
  const merged = new Map<string, PropertyTransformerEntries>();
  for (const { properties, takes } of resolved) {
    for (const [property, entries] of properties) {
      if (!takes(property)) continue;
      const kept = merged.get(property) ?? { transforms: [] };
      merged.set(property, {
        type: entries.type ?? kept.type,
        expose: entries.expose ?? kept.expose,
        exclude: entries.exclude ?? kept.exclude,
        transforms: entries.transforms.length > 0 ? entries.transforms : kept.transforms,
      });
    }
  }
  const byProperty = new Map(
    [...merged].map(([property, entries]) => [property, entriesOfProperty(definition.helper, property, entries)]),
  );
  return { byProperty, classEntries: resolved.slice(0, 1).flatMap(source => source.classEntries) };
}

/** Gives the prototype of the mapped type the declared type of each property it takes, when reflect-metadata is loaded. */
function copyDeclaredTypes(derived: AnyClass, sources: readonly MappedSource[], properties: ReadonlySet<string>): void {
  const reflect = Reflect as ReflectWithMetadata;
  if (typeof reflect.getMetadata !== 'function' || typeof reflect.defineMetadata !== 'function') return;
  for (const { cls, takes } of sources) {
    for (const property of properties) {
      if (!takes(property)) continue;
      const type = reflect.getMetadata('design:type', cls.prototype as object, property);
      if (type !== undefined) reflect.defineMetadata('design:type', type, derived.prototype as object, property);
    }
  }
}

/**
 * Makes the class of a mapped type: a class that extends nothing, whose constructor copies the initial values of its
 * classes, and whose decorator metadata holds, as entries of standard decorators, the rules, the `@JSONSchema()`
 * schemas and the class-transformer decorators of the properties it takes. Every copy of the libraries reads them as
 * it reads those of a class compiled with standard decorators.
 */
export function createMappedType<T extends object>(definition: MappedTypeDefinition): MappedType<T> {
  const rules = propertyRules(definition);
  const schemas = schemaEntries(definition.sources);
  const transformer = transformerEntries(definition);
  const { sources } = definition;
  // eslint-disable-next-line @typescript-eslint/no-extraneous-class -- its instances hold the data its constructor copies.
  const Derived = class {
    constructor() {
      copyInitialValues(this, sources);
    }
  };
  Object.defineProperty(Derived, 'name', { value: definition.name, configurable: true });
  defineDecoratorMetadata(
    Derived,
    new Map<symbol, readonly unknown[]>([
      [ENTRIES, validationEntries(definition, rules)],
      [SCHEMAS, [...schemas.values()].flat()],
      [TRANSFORMER_ENTRIES, [...[...transformer.byProperty.values()].flat(), ...transformer.classEntries]],
    ]),
  );
  copyDeclaredTypes(Derived, sources, new Set([...rules.keys(), ...schemas.keys(), ...transformer.byProperty.keys()]));
  // TypeScript cannot see the properties that the constructor and the metadata give the instances: they are those of
  // T, as the fields that a class declares without initializers are those its instances get once filled.
  return Derived as MappedType<T>;
}
