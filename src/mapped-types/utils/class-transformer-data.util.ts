import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import { getOwnMetadataValue } from '../../metadata/standard-metadata.js';
import { unknownTransformerShape } from '../../utils/transformer-shape.util.js';
import type {
  ClassTransformerEntry,
  ClassTransformerKind,
  ClassTransformerSharedData,
} from '../interfaces/class-transformer-data.interface.js';

/** The key of the shared data of class-transformer on the global object. */
const SHARED_DATA = Symbol.for('@kken94/class-transformer.metadata-storage.v2');

/** The key of the entries of class-transformer in the decorator metadata of a class. */
export const TRANSFORMER_ENTRIES: symbol = Symbol.for('@kken94/class-transformer.decorator-entries.v2');

// Where class-transformer 1.x keeps its metadata, in a shape that this version cannot read: maps by class on the global
// object, and entries in the decorator metadata of a class.
const EARLIER_SHARED_DATA = Symbol.for('@kken94/class-transformer.metadata-storage.v1');
const EARLIER_ENTRIES = Symbol.for('@kken94/class-transformer.decorator-entries.v1');

/** The kinds of the decorators of a property, in the order in which a mapped type writes them. */
export const PROPERTY_KINDS: readonly ClassTransformerKind[] = ['type', 'expose', 'exclude', 'transform'];

/** The kinds of the decorators that a class itself takes. */
const CLASS_KINDS: ReadonlySet<unknown> = new Set(['expose', 'exclude', 'discriminator']);

/** How `@Expose()` or `@Exclude()` on a class treats its properties, and those of its subclasses without either. */
type TransformerStrategy = 'excludeAll' | 'exposeAll' | 'none';

/**
 * The directions of a transformation, as the `toClassOnly` and `toPlainOnly` options of `@Expose()` and `@Exclude()`
 * name them: to a class, as `plainToInstance` and `instanceToInstance` transform, and to a plain object.
 */
type Direction = 'toClass' | 'toPlain';

const DIRECTIONS: readonly Direction[] = ['toClass', 'toPlain'];

/** What class-transformer says about one property of a class: for each kind, the entries that say it on one class. */
export type PropertyEntries = Readonly<Record<ClassTransformerKind, readonly ClassTransformerEntry[]>>;

/** What class-transformer says about a class, resolved as its storage resolves it. */
export interface TransformerMetadata {
  /** The entries of each property that the class or one of its ancestors decorates, in the order they are written. */
  readonly properties: ReadonlyMap<string, PropertyEntries>;
  /** The entries of `@Expose()` and `@Exclude()` on the class that gives the strategy. */
  readonly classEntries: readonly ClassTransformerEntry[];
  /** The strategy of the class: 'none' with both decorators, and when no class of the chain has either. */
  readonly strategy: TransformerStrategy;
  /** What limits the strategy to some transformations, as a text to compare; empty when nothing does. */
  readonly strategyLimits: string;
  /**
   * The class whose `@Expose()` or `@Exclude()` gives the strategy: the class itself, or else its nearest ancestor with
   * either. The class itself when no class of the chain has them.
   */
  readonly strategyFrom: AnyClass;
}

/** A class of a hierarchy, with its own entries in the order in which its decorators were applied. */
interface ChainLink {
  readonly cls: AnyClass;
  readonly entries: readonly ClassTransformerEntry[];
}

function isObject(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null;
}

/** Tells the shared data of class-transformer 2.x. */
function isSharedData(value: unknown): value is ClassTransformerSharedData {
  return isObject(value) && value.version === 2 && isObject(value.entries) && typeof value.entries.get === 'function';
}

/**
 * The shared data of class-transformer; undefined when it is not loaded. Data of another version alone throws, since
 * the mapped types would otherwise make classes without its decorators.
 */
function sharedData(): ClassTransformerSharedData | undefined {
  const data: unknown = Reflect.get(globalThis, SHARED_DATA);
  if (isSharedData(data)) return data;
  if (data === undefined && Reflect.get(globalThis, EARLIER_SHARED_DATA) === undefined) return undefined;
  throw unknownTransformerShape();
}

/** Tells a class that class-transformer 1.x decorated, next to a 2.x that is loaded too. */
function hasEarlierEntries(cls: AnyClass): boolean {
  if (getOwnMetadataValue(cls, EARLIER_ENTRIES) !== undefined) return true;
  const data: unknown = Reflect.get(globalThis, EARLIER_SHARED_DATA);
  return isObject(data) && Object.values(data).some(field => field instanceof Map && field.has(cls));
}

/** Tells an entry that class-transformer 2.x can read, as far as the mapped types read it. */
function isEntry(value: unknown): value is ClassTransformerEntry {
  if (!isObject(value) || !isObject(value.metadata) || !isObject(value.metadata.options)) return false;
  const { propertyName } = value.metadata;
  if (typeof propertyName === 'string') return PROPERTY_KINDS.some(kind => kind === value.kind);
  return propertyName === undefined && CLASS_KINDS.has(value.kind);
}

/** The entries of a class itself: those of the shared data, then those of its decorator metadata. */
function entriesOf(cls: AnyClass): ClassTransformerEntry[] {
  if (hasEarlierEntries(cls)) throw unknownTransformerShape();
  return [sharedData()?.entries.get(cls), getOwnMetadataValue(cls, TRANSFORMER_ENTRIES)].flatMap(list => {
    if (list === undefined) return [];
    if (!Array.isArray(list) || !(list as unknown[]).every(isEntry)) throw unknownTransformerShape();
    return list as ClassTransformerEntry[];
  });
}

/** The class and its ancestors, the nearest first, as class-transformer walks them. */
function chainOf(cls: AnyClass): ChainLink[] {
  const chain: ChainLink[] = [];
  for (
    let link: unknown = cls;
    typeof link === 'function' && (link as { prototype?: unknown }).prototype !== undefined;
    link = Object.getPrototypeOf(link)
  ) {
    chain.push({ cls: link as AnyClass, entries: entriesOf(link as AnyClass) });
  }
  return chain;
}

/**
 * Whether an `@Expose()` or an `@Exclude()` applies in a direction, as class-transformer tells it: `toClassOnly` or
 * `toPlainOnly` limits it to one, while both, like neither, apply it in both.
 */
function appliesIn({ metadata: { options } }: ClassTransformerEntry, direction: Direction): boolean {
  const toClassOnly = options.toClassOnly === true;
  const toPlainOnly = options.toPlainOnly === true;
  return toClassOnly === toPlainOnly || (direction === 'toClass' ? toClassOnly : toPlainOnly);
}

/**
 * The `@Expose()`s that a property has in each direction: those of the nearest class that gives it one there. One that a
 * nearer class replaces in the other direction is limited to its own.
 *
 * @param classes - The `@Expose()`s of the property on the class, then on its ancestors, the nearest first.
 */
function nearestExposes(classes: readonly (readonly ClassTransformerEntry[])[]): ClassTransformerEntry[] {
  const holderOf = (direction: Direction): number =>
    classes.findIndex(entries => entries.some(entry => appliesIn(entry, direction)));
  const holders = { toClass: holderOf('toClass'), toPlain: holderOf('toPlain') };
  return classes.flatMap((entries, index) =>
    entries.flatMap(entry => {
      const isTaken = (direction: Direction): boolean => holders[direction] === index && appliesIn(entry, direction);
      const toClassOnly = isTaken('toClass');
      const toPlainOnly = isTaken('toPlain');
      if (!toClassOnly && !toPlainOnly) return [];
      if (toClassOnly === appliesIn(entry, 'toClass') && toPlainOnly === appliesIn(entry, 'toPlain')) return [entry];
      const { metadata } = entry;
      return [{ ...entry, metadata: { ...metadata, options: { ...metadata.options, toClassOnly, toPlainOnly } } }];
    }),
  );
}

/**
 * The entries of a property on one class that say what those of a class and of its ancestors say together: the top
 * `@Type()` of the nearest class that has one, the nearest `@Expose()`s of each direction, and every `@Exclude()` and
 * `@Transform()`. class-transformer runs the functions of the last entry first, so those of the ancestors are the last.
 *
 * @param classes - The entries of the property on the class, then on its ancestors, the nearest first.
 */
function resolveProperty(classes: readonly (readonly ClassTransformerEntry[])[]): PropertyEntries {
  const ofKind = (kind: ClassTransformerKind): ClassTransformerEntry[][] =>
    classes.map(entries => entries.filter(entry => entry.kind === kind));
  return {
    type: (ofKind('type').find(entries => entries.length > 0) ?? []).slice(-1),
    expose: nearestExposes(ofKind('expose')),
    exclude: ofKind('exclude').reverse().flat(),
    transform: ofKind('transform').flat(),
  };
}

/** What limits an `@Expose()` or an `@Exclude()` to some transformations, as a text; undefined when nothing does. */
function limitsOf(entry: ClassTransformerEntry): string | undefined {
  const { groups, since, until } = entry.metadata.options;
  const directions = DIRECTIONS.filter(direction => appliesIn(entry, direction));
  const isLimited = directions.length === 1 || [groups, since, until].some(limit => limit !== undefined);
  return isLimited ? JSON.stringify([entry.kind, directions, groups, since, until]) : undefined;
}

/**
 * The `@Expose()` and `@Exclude()` that a class takes its strategy from: its own, or else those of its nearest ancestor
 * with any. When all of them are limited to some transformations, the others take the strategy of an ancestor farther
 * up, if any has one: the class of a mapped type, which extends nothing, cannot say it.
 */
function resolveStrategy(
  helper: string,
  cls: AnyClass,
  chain: readonly ChainLink[],
): Omit<TransformerMetadata, 'properties'> {
  const [nearest, farther] = chain
    .map(link => ({
      cls: link.cls,
      classEntries: link.entries.filter(
        ({ kind, metadata }) => metadata.propertyName === undefined && kind !== 'discriminator',
      ),
    }))
    .filter(({ classEntries }) => classEntries.length > 0);
  if (nearest === undefined) return { classEntries: [], strategy: 'none', strategyLimits: '', strategyFrom: cls };
  const { classEntries } = nearest;
  const limits = classEntries.map(limitsOf).filter(limit => limit !== undefined);
  if (farther !== undefined && limits.length === classEntries.length) {
    throw new TypeError(
      `${helper}: the @Expose() or @Exclude() on ${nearest.cls.name} is for some transformations only, and the others ` +
        `take the one on ${farther.cls.name}, which one class cannot say. Give ${nearest.cls.name} one without ` +
        'toClassOnly, toPlainOnly, groups, since or until.',
    );
  }
  const exposes = classEntries.some(({ kind }) => kind === 'expose');
  const excludes = classEntries.some(({ kind }) => kind === 'exclude');
  return {
    classEntries,
    strategy: exposes === excludes ? 'none' : exposes ? 'exposeAll' : 'excludeAll',
    strategyLimits: limits.sort().join(),
    strategyFrom: nearest.cls,
  };
}

/**
 * The names of the properties that the classes decorate, in the order in which class-transformer writes them: by their
 * first `@Expose()` in that direction, those of the ancestors before those of the class. Of two properties that share a
 * name in plain objects, the last one gives the value.
 */
function propertyNames(chain: readonly ChainLink[]): Set<string> {
  const written = [...chain.slice(1), ...chain.slice(0, 1)]
    .flatMap(({ entries }) => entries)
    .filter(entry => entry.kind === 'expose' && appliesIn(entry, 'toPlain'));
  const all = [...written, ...chain.flatMap(({ entries }) => entries)];
  return new Set(all.flatMap(({ metadata: { propertyName } }) => propertyName ?? []));
}

/**
 * What class-transformer says about a class, read from its shared data and from the decorator metadata of the classes,
 * and resolved as its storage resolves it, so that one class without ancestors can say it.
 *
 * @param helper - The call of the mapped type, for the errors.
 */
export function resolveTransformerMetadata(helper: string, cls: AnyClass): TransformerMetadata {
  const chain = chainOf(cls);
  const properties = new Map(
    [...propertyNames(chain)].map(name => [
      name,
      resolveProperty(chain.map(({ entries }) => entries.filter(({ metadata }) => metadata.propertyName === name))),
    ]),
  );
  return { properties, ...resolveStrategy(helper, cls, chain) };
}
