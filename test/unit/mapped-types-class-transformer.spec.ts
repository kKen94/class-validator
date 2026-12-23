import {
  Exclude,
  Expose,
  Transform,
  instanceToPlain,
  plainToInstance,
  snakeCaseNaming,
} from '@kken94/class-transformer';
import type { ClassTransformOptions, ExcludeOptions, ExposeOptions, ScopeOptions } from '@kken94/class-transformer';
import fc from 'fast-check';
import { OmitType } from '../../src/mapped-types';

// A mapped type that keeps every property writes the decorators of a class and of its ancestors on one class:
// class-transformer must do the same with both, whatever the decorators and the options.

type DataClass = new () => object;
type Decorate = (cls: DataClass) => void;

const PROPERTIES = ['id', 'userName', 'note'] as const;
const METADATA_KEY = (Symbol as { metadata?: symbol }).metadata ?? Symbol.for('Symbol.metadata');

const scope: fc.Arbitrary<ScopeOptions> = fc.record(
  {
    toClassOnly: fc.boolean(),
    toPlainOnly: fc.boolean(),
    groups: fc.constantFrom<string[]>(['a'], ['b'], ['a', 'b']),
    since: fc.constantFrom(1, 2),
    until: fc.constantFrom(2, 3),
  },
  { requiredKeys: [] },
);
const exposeOptions: fc.Arbitrary<ExposeOptions> = fc.oneof(
  scope,
  fc.tuple(scope, fc.constantFrom('x', 'y', 'id')).map(([limits, name]) => ({ ...limits, name })),
  fc.tuple(scope, fc.constantFrom('p', 'q')).map(([limits, key]) => ({ ...limits, path: ['nested', key] })),
);
const excludeOptions: fc.Arbitrary<ExcludeOptions> = fc.oneof(
  scope,
  scope.map(limits => ({ ...limits, if: ({ value }: { value: unknown }) => value === 'secret' })),
);

/** Applies a decorator to a property, as experimentalDecorators do, which leaves an entry in the shared data. */
const onProperty =
  (decorator: ReturnType<typeof Expose | typeof Transform>, property: string): Decorate =>
  cls => {
    (decorator as PropertyDecorator)(cls.prototype as object, property);
  };

const propertyDecorator: fc.Arbitrary<Decorate> = fc.constantFrom(...PROPERTIES).chain(property =>
  fc.oneof(
    exposeOptions.map(options => onProperty(Expose(options), property)),
    excludeOptions.map(options => onProperty(Exclude(options), property)),
    fc.tuple(scope, fc.constantFrom('+', '-')).map(([limits, mark]) =>
      onProperty(
        Transform(({ value }) => `${String(value)}${mark}`, limits),
        property,
      ),
    ),
  ),
);
const classDecorator: fc.Arbitrary<Decorate> = fc.oneof(
  scope.map(options => (cls: DataClass) => void (Expose(options) as ClassDecorator)(cls)),
  scope.map(options => (cls: DataClass) => void (Exclude(options) as ClassDecorator)(cls)),
);

/** The entries of a class move from the shared data to its decorator metadata, where standard decorators leave them. */
function moveEntries(cls: DataClass): void {
  const shared = Reflect.get(globalThis, Symbol.for('@kken94/class-transformer.metadata-storage.v2')) as {
    revision: number;
    entries: WeakMap<object, unknown>;
  };
  const entries = shared.entries.get(cls);
  shared.entries.delete(cls);
  shared.revision++;
  const key = Symbol.for('@kken94/class-transformer.decorator-entries.v2');
  Object.defineProperty(cls, METADATA_KEY, { value: { [key]: entries }, configurable: true });
}

/** A class that extends the one of the levels before it, and has the decorators of its level. */
const level = fc.record({
  properties: fc.array(propertyDecorator, { maxLength: 5 }),
  own: fc.array(classDecorator, { maxLength: 2 }),
  isStandard: fc.boolean(),
});
const hierarchy: fc.Arbitrary<DataClass> = fc.array(level, { minLength: 1, maxLength: 3 }).map(levels => {
  class Root {
    id = 'one';
    userName = 'ada';
    note = 'secret';
  }
  let leaf: DataClass = Root;
  for (const { properties, own, isStandard } of levels) {
    const Next = class Next extends (leaf as new () => Root) {};
    for (const decorate of [...properties, ...own]) decorate(Next);
    if (isStandard && properties.length + own.length > 0) moveEntries(Next);
    leaf = Next;
  }
  return leaf;
});

const transformOptions: fc.Arbitrary<ClassTransformOptions> = fc.record(
  {
    groups: fc.constantFrom<string[]>(['a'], ['b'], ['c']),
    version: fc.constantFrom(1, 2, 3),
    strategy: fc.constantFrom('excludeAll' as const, 'exposeAll' as const),
    excludeExtraneousValues: fc.boolean(),
    ignoreDecorators: fc.boolean(),
    exposeNullFields: fc.boolean(),
    namingPolicy: fc.constant(snakeCaseNaming),
    direction: fc.constantFrom('input' as const, 'output' as const),
  },
  { requiredKeys: [] },
);

/**
 * What a function gives, or the message of its error: that of the properties that take one place says which place, and
 * two of the properties, not always the same two when they are three.
 */
function outcomeOf(cls: DataClass, run: () => unknown): unknown {
  try {
    return run();
  } catch (error) {
    return (error as Error).message
      .replaceAll(cls.name, 'the class')
      .replace(/^The properties \w+ and \w+ of/, 'Two properties of');
  }
}

const PLAIN = { id: '1', userName: '2', user_name: '3', note: '4', x: '5', y: '6', nested: { p: '7', q: '8' } };

/** The names that `@Expose()` gives here, besides those of the properties. */
const NAMES = ['x', 'y', 'nested'];

/**
 * The properties of an instance made from PLAIN. The names of `@Expose()` are left out: class-transformer drops the one
 * of an ancestor that a nearer class replaces, which the mapped type does not have and keeps as any unknown key.
 */
function instanceOf(cls: DataClass, options: ClassTransformOptions): unknown {
  return Object.fromEntries(
    Object.entries(plainToInstance(cls, PLAIN, options)).filter(([key]) => !NAMES.includes(key)),
  );
}

describe('a mapped type with every property', () => {
  it('is transformed as its class, whatever the decorators of class-transformer', () => {
    let compared = 0;
    const refusals: string[] = [];
    fc.assert(
      fc.property(hierarchy, transformOptions, (cls, options) => {
        let derived: DataClass;
        try {
          derived = OmitType(cls, []);
        } catch (error) {
          refusals.push((error as Error).message);
          return;
        }
        compared++;
        for (const run of [
          // The values differ, so that they show which of two properties with one name is written.
          (target: DataClass) => instanceToPlain(new target(), options),
          (target: DataClass) => instanceOf(target, options),
        ]) {
          expect(outcomeOf(derived, () => run(derived))).toEqual(outcomeOf(cls, () => run(cls)));
        }
      }),
      { numRuns: 500 },
    );
    // The only classes refused are those whose own decorators one class cannot say.
    expect(refusals.filter(message => !message.includes('is for some transformations only'))).toEqual([]);
    // Both cases are common, so that neither hides the other.
    expect(compared).toBeGreaterThan(250);
    expect(refusals.length).toBeGreaterThan(10);
  });
});
