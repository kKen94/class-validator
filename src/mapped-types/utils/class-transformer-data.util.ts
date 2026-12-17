import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import { getOwnMetadataValue } from '../../metadata/standard-metadata.js';
import type {
  ClassTransformerEntry,
  ClassTransformerKind,
  ClassTransformerRecord,
  ClassTransformerSharedData,
} from '../interfaces/class-transformer-data.interface.js';

/** The key of the shared data of class-transformer on the global object. */
const SHARED_DATA = Symbol.for('@kken94/class-transformer.metadata-storage.v1');

/** The key of the entries of class-transformer in the decorator metadata of a class. */
export const TRANSFORMER_ENTRIES: symbol = Symbol.for('@kken94/class-transformer.decorator-entries.v1');

const KINDS: ReadonlySet<string> = new Set<ClassTransformerKind>(['type', 'transform', 'expose', 'exclude']);

/** How `@Expose()` or `@Exclude()` on a class treats its properties, and those of its subclasses without either. */
type TransformerStrategy = 'excludeAll' | 'exposeAll' | 'none';

/**
 * The directions of a transformation, as the `toClassOnly` and `toPlainOnly` options of `@Expose()` and `@Exclude()`
 * name them: to a class, as `plainToInstance` and `instanceToInstance` transform, and to a plain object.
 */
type Direction = 'toClass' | 'toPlain';

/** A property that a class exposes with a different `@Expose()` in each direction, which no entry can stand for. */
interface SplitExpose {
  /** The class whose hierarchy holds the two decorators. */
  readonly splitIn: AnyClass;
}

/** What class-transformer says about one property of a class, as entries of decorators. */
export interface PropertyTransformerEntries {
  type?: ClassTransformerEntry;
  /** The `@Expose()` that stands for those of the class and its ancestors, or the class when none can. */
  expose?: ClassTransformerEntry | SplitExpose;
  /** The `@Exclude()` that leaves the property out in every direction where the class or an ancestor does. */
  exclude?: ClassTransformerEntry;
  /** The `@Transform()` entries of the class, then those of its ancestors, the nearest first. */
  transforms: ClassTransformerEntry[];
}

/** What class-transformer says about a class, resolved as its storage resolves it. */
export interface TransformerMetadata {
  /** The entries of each property that the class or one of its ancestors decorates. */
  readonly properties: ReadonlyMap<string, PropertyTransformerEntries>;
  /** The entries of `@Expose()` and `@Exclude()` on the class that gives the strategy. */
  readonly classEntries: readonly ClassTransformerEntry[];
  /** The strategy of the class: 'none' with both decorators, and when no class of the chain has either. */
  readonly strategy: TransformerStrategy;
  /**
   * The class whose `@Expose()` or `@Exclude()` gives the strategy: the class itself, or else its nearest ancestor with
   * either. The class itself when no class of the chain has them.
   */
  readonly strategyFrom: AnyClass;
}

/** The records that a class gives itself, from the shared data and then from its own entries. */
interface OwnRecords {
  readonly types: Map<string, ClassTransformerRecord>;
  readonly transforms: Map<string, ClassTransformerRecord[]>;
  readonly exposes: Map<string | undefined, ClassTransformerRecord>;
  readonly excludes: Map<string | undefined, ClassTransformerRecord>;
}

/** The records of one property in the class and its ancestors, the nearest class first. */
interface ChainRecords {
  type?: ClassTransformerRecord;
  readonly exposes: ClassTransformerRecord[];
  readonly excludes: ClassTransformerRecord[];
  readonly transforms: ClassTransformerRecord[];
}

function unknownShape(): TypeError {
  return new TypeError(
    '@kken94/class-transformer keeps its metadata in a shape that this version of @kken94/class-validator does not ' +
      'know: use versions of the two packages released together.',
  );
}

function isObject(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null;
}

/** Tells the shared data of class-transformer 1.x: an object of version 1 whose four maps have a `get` method. */
function isSharedData(value: unknown): value is ClassTransformerSharedData {
  const isMap = (field: unknown): boolean => isObject(field) && typeof field.get === 'function';
  return (
    isObject(value) &&
    value.version === 1 &&
    [value.types, value.transforms, value.exposes, value.excludes].every(isMap)
  );
}

/**
 * The shared data of class-transformer: undefined when it is not loaded. A shape of another version throws, since the
 * mapped types would otherwise make classes without its decorators.
 */
function sharedData(): ClassTransformerSharedData | undefined {
  const data: unknown = Reflect.get(globalThis, SHARED_DATA);
  if (data === undefined || isSharedData(data)) return data;
  throw unknownShape();
}

/**
 * Tells an entry in the shape of version 1, as far as the mapped types read it: a known kind, and metadata that names
 * its property, which only `@Expose()` and `@Exclude()` on the class itself leave out, as class-transformer requires.
 */
function isEntry(value: unknown): value is ClassTransformerEntry {
  if (!isObject(value) || typeof value.kind !== 'string' || !KINDS.has(value.kind) || !isObject(value.metadata)) {
    return false;
  }
  const name = value.metadata.propertyName;
  return typeof name === 'string' || (name === undefined && (value.kind === 'expose' || value.kind === 'exclude'));
}

/** The entries that standard decorators, or a mapped type, gave a class itself. */
function ownEntries(cls: AnyClass): readonly ClassTransformerEntry[] {
  const list = getOwnMetadataValue(cls, TRANSFORMER_ENTRIES);
  if (list === undefined) return [];
  if (!Array.isArray(list) || !(list as unknown[]).every(isEntry)) throw unknownShape();
  return list as ClassTransformerEntry[];
}

/** A record of the shared data as the metadata of an entry: without its class. */
function withoutTarget(record: ClassTransformerRecord): ClassTransformerRecord {
  return Object.fromEntries(Object.entries(record).filter(([field]) => field !== 'target'));
}

function getOrCreate<K, V>(map: Map<K, V>, key: K, create: () => V): V {
  let value = map.get(key);
  if (value === undefined) {
    value = create();
    map.set(key, value);
  }
  return value;
}

/** The records of a class: those of the shared data, then those of its entries, which replace them for a property. */
function ownRecords(data: ClassTransformerSharedData | undefined, cls: AnyClass): OwnRecords {
  const records: OwnRecords = { types: new Map(), transforms: new Map(), exposes: new Map(), excludes: new Map() };
  for (const [name, record] of data?.types.get(cls) ?? []) records.types.set(name, withoutTarget(record));
  for (const [name, list] of data?.transforms.get(cls) ?? []) records.transforms.set(name, list.map(withoutTarget));
  for (const [name, record] of data?.exposes.get(cls) ?? []) records.exposes.set(name, withoutTarget(record));
  for (const [name, record] of data?.excludes.get(cls) ?? []) records.excludes.set(name, withoutTarget(record));
  for (const { kind, metadata } of ownEntries(cls)) {
    const name = metadata.propertyName;
    // ownEntries checked that the entry of a type or a transform names its property.
    if (kind === 'expose' || kind === 'exclude') records[`${kind}s`].set(name, metadata);
    else if (kind === 'type') records.types.set(String(name), metadata);
    else getOrCreate(records.transforms, String(name), () => []).push(metadata);
  }
  return records;
}

/** The class and its ancestors, the nearest first, as class-transformer walks them. */
function chainOf(cls: AnyClass): AnyClass[] {
  const chain = [cls];
  for (
    let base: unknown = Object.getPrototypeOf(cls);
    typeof base === 'function' && (base as { prototype?: unknown }).prototype !== undefined;
    base = Object.getPrototypeOf(base)
  ) {
    chain.push(base as AnyClass);
  }
  return chain;
}

/** The options of a record, or none. */
function optionsOf(record: ClassTransformerRecord): Readonly<Record<string, unknown>> {
  return isObject(record.options) ? record.options : {};
}

/**
 * Whether the record of an `@Expose()` or an `@Exclude()` applies in a direction, as class-transformer tells it:
 * `toClassOnly` or `toPlainOnly` limits it to one direction, while both, like neither, apply it in both.
 */
function appliesIn(record: ClassTransformerRecord, direction: Direction): boolean {
  const options = optionsOf(record);
  const toClassOnly = options.toClassOnly === true;
  const toPlainOnly = options.toPlainOnly === true;
  if (toClassOnly === toPlainOnly) return true;
  return direction === 'toClass' ? toClassOnly : toPlainOnly;
}

/** A copy of a record that applies in both directions: without `toClassOnly` and `toPlainOnly` in its options. */
function inBothDirections(record: ClassTransformerRecord): ClassTransformerRecord {
  const options = Object.entries(optionsOf(record)).filter(
    ([name]) => name !== 'toClassOnly' && name !== 'toPlainOnly',
  );
  return { ...record, options: Object.fromEntries(options) };
}

/**
 * Whether two values that decorators keep in their records are the same: equal primitives, or objects and arrays whose
 * values are the same, where a key whose value is undefined counts as a missing key.
 */
function sameValue(first: unknown, second: unknown): boolean {
  if (Object.is(first, second)) return true;
  if (!isObject(first) || !isObject(second)) return false;
  const keysOf = (value: Readonly<Record<string, unknown>>): string[] =>
    Object.keys(value).filter(key => value[key] !== undefined);
  const keys = keysOf(first);
  return keys.length === keysOf(second).length && keys.every(key => sameValue(first[key], second[key]));
}

/**
 * The `@Exclude()` of a property as one record: class-transformer leaves the property out in every direction where a
 * class of the hierarchy excludes it. That is the nearest record that applies in exactly those directions, or, when the
 * classes exclude the property in one direction each, the nearest record made to apply in both.
 *
 * @param records - The records of the property, the nearest class first.
 */
function excludeOf(records: readonly ClassTransformerRecord[]): ClassTransformerRecord | undefined {
  const [nearest] = records;
  if (nearest === undefined) return undefined;
  const toClass = records.some(record => appliesIn(record, 'toClass'));
  const toPlain = records.some(record => appliesIn(record, 'toPlain'));
  const exact = records.find(
    record => appliesIn(record, 'toClass') === toClass && appliesIn(record, 'toPlain') === toPlain,
  );
  return exact ?? inBothDirections(nearest);
}

/**
 * The `@Expose()` of a property as one entry: in each direction, class-transformer takes the nearest record that
 * applies there. One entry stands for both when they are one record, when one direction has none, or when the two
 * differ only in their direction; otherwise the property is split.
 *
 * @param cls - The class, which a split names.
 * @param records - The records of the property, the nearest class first.
 */
function exposeOf(cls: AnyClass, records: readonly ClassTransformerRecord[]): PropertyTransformerEntries['expose'] {
  const toClass = records.find(record => appliesIn(record, 'toClass'));
  const toPlain = records.find(record => appliesIn(record, 'toPlain'));
  if (toClass === undefined || toPlain === undefined || toClass === toPlain) {
    const metadata = toClass ?? toPlain;
    return metadata === undefined ? undefined : { kind: 'expose', metadata };
  }
  const both = inBothDirections(toClass);
  return sameValue(both, inBothDirections(toPlain)) ? { kind: 'expose', metadata: both } : { splitIn: cls };
}

/** The entries of a property, from its records in the class and its ancestors. */
function resolveProperty(cls: AnyClass, records: ChainRecords): PropertyTransformerEntries {
  const entries: PropertyTransformerEntries = {
    transforms: records.transforms.map(metadata => ({ kind: 'transform', metadata })),
  };
  if (records.type !== undefined) entries.type = { kind: 'type', metadata: records.type };
  const expose = exposeOf(cls, records.exposes);
  if (expose !== undefined) entries.expose = expose;
  const exclude = excludeOf(records.excludes);
  if (exclude !== undefined) entries.exclude = { kind: 'exclude', metadata: exclude };
  return entries;
}

/**
 * What class-transformer says about a class, read from its shared data and from the entries of the classes, and
 * resolved as its storage resolves it. For each property: the `@Type()` of the class or else of its nearest ancestor
 * that has one; in each direction, the nearest `@Expose()` that applies there; the `@Exclude()` of every class of the
 * hierarchy, each in its directions; and the `@Transform()` of the class and of every ancestor. The strategy is the one
 * that `@Expose()` or `@Exclude()` on the class gives or, when it has neither, the one of its nearest ancestor with
 * either: 'none' when that class has both. Without class-transformer, only entries count.
 */
export function resolveTransformerMetadata(cls: AnyClass): TransformerMetadata {
  const data = sharedData();
  const chain = chainOf(cls);
  const own = chain.map(link => ownRecords(data, link));
  const chainRecords = new Map<string, ChainRecords>();
  const recordsOf = (name: string): ChainRecords =>
    getOrCreate(chainRecords, name, () => ({ exposes: [], excludes: [], transforms: [] }));
  for (const records of own) {
    for (const [name, record] of records.types) recordsOf(name).type ??= record;
    for (const [name, list] of records.transforms) recordsOf(name).transforms.push(...list);
    for (const [name, record] of records.exposes) if (name !== undefined) recordsOf(name).exposes.push(record);
    for (const [name, record] of records.excludes) if (name !== undefined) recordsOf(name).excludes.push(record);
  }
  const properties = new Map([...chainRecords].map(([name, records]) => [name, resolveProperty(cls, records)]));
  const holder = own.findIndex(records => records.exposes.has(undefined) || records.excludes.has(undefined));
  const expose = own[holder]?.exposes.get(undefined);
  const exclude = own[holder]?.excludes.get(undefined);
  const classEntries: ClassTransformerEntry[] = [];
  if (expose) classEntries.push({ kind: 'expose', metadata: expose });
  if (exclude) classEntries.push({ kind: 'exclude', metadata: exclude });
  const strategy = (expose === undefined) === (exclude === undefined) ? 'none' : exclude ? 'excludeAll' : 'exposeAll';
  return { properties, classEntries, strategy, strategyFrom: chain[holder] ?? cls };
}
