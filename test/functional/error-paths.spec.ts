import * as fc from 'fast-check';
import {
  AnyOf,
  IsInt,
  IsOptional,
  ValidateBy,
  ValidateEach,
  ValidateNested,
  isInt,
  registerDecorator,
  toStandardSchema,
  validate,
  validateSync,
} from '../../src';
import type { MemberDecorator, ValidationError, ValidationOptions, ValidatorOptions } from '../../src';

// Whatever the client sends, the errors and the issues must tell the place of each wrong value, and nothing else.
// fast-check draws the values and the keys, among them the names that every object inherits.

const names = fc.oneof(fc.string(), fc.constantFrom('__proto__', 'constructor', 'toString', '', '0', '1', 'a b'));

/** The path of each error with constraints of its own, with the keys of the constraints. */
function failedPaths(errors: readonly ValidationError[], parent: readonly string[] = []): [string[], string[]][] {
  return errors.flatMap(error => {
    const path = [...parent, error.property];
    const own: [string[], string[]][] = error.constraints ? [[path, Object.keys(error.constraints)]] : [];
    return [...own, ...failedPaths(error.children ?? [], path)];
  });
}

describe('the errors of a tree of objects, collections and records', () => {
  /** A class of nodes, whose leaves a rule checks. */
  const nodesWith = (rule: (options?: ValidationOptions) => MemberDecorator) => {
    class Node {
      @rule() leaf: unknown;
      @rule({ each: true }) leaves: unknown;
      @rule({ each: 'record' }) named: unknown;
      @ValidateNested({ each: true }) nodes: unknown;
      @ValidateNested({ each: 'record' }) byName: unknown;
      @IsOptional() @ValidateNested() child: unknown;
    }
    return Node;
  };
  const Node = nodesWith(IsInt);
  const AsyncNode = nodesWith(options =>
    ValidateBy(
      { name: 'isInt', async: true, validator: { validate: value => Promise.resolve(isInt(value)) } },
      options,
    ),
  );

  /** How to make a node: a leaf is right or wrong, and a collection is an array, a Set or a Map. */
  interface Plan {
    leaf: boolean;
    leaves: Items<boolean>;
    named: [string, boolean][];
    nodes: Items<Plan>;
    byName: [string, Plan][];
    child: Plan | undefined;
  }
  interface Items<T> {
    kind: 'array' | 'Set' | 'Map';
    entries: [string | number, T][];
  }

  const entriesOf = <K, T>(keys: fc.Arbitrary<K>, items: fc.Arbitrary<T>): fc.Arbitrary<[K, T][]> =>
    fc.uniqueArray(fc.tuple(keys, items), { maxLength: 3, selector: ([key]) => key });
  const itemsOf = <T>(items: fc.Arbitrary<T>): fc.Arbitrary<Items<T>> =>
    fc.record({
      kind: fc.constantFrom('array' as const, 'Set' as const, 'Map' as const),
      entries: entriesOf(fc.oneof(names, fc.integer()), items),
    });
  const planOf = (depth: number): fc.Arbitrary<Plan> =>
    fc.record({
      leaf: fc.boolean(),
      leaves: itemsOf(fc.boolean()),
      named: entriesOf(names, fc.boolean()),
      nodes: depth > 0 ? itemsOf(planOf(depth - 1)) : fc.constant({ kind: 'array' as const, entries: [] }),
      byName: depth > 0 ? entriesOf(names, planOf(depth - 1)) : fc.constant([]),
      child: depth > 0 ? fc.option(planOf(depth - 1), { nil: undefined }) : fc.constant(undefined),
    });

  /** Makes the node of a plan, and adds the path of each wrong leaf, with the keys as they are. */
  function nodeOf(cls: typeof Node, plan: Plan, wrong: PropertyKey[][], path: readonly PropertyKey[] = []): object {
    let count = 0;
    // The values are all different, since a Set holds each value once.
    const leafAt = (isRight: boolean, place: readonly PropertyKey[]): unknown => {
      count++;
      if (isRight) return count;
      wrong.push([...place]);
      return `wrong ${count}`;
    };
    const collectionOf = <T>({ kind, entries }: Items<T>, place: PropertyKey[], make: MakeItem<T>): unknown => {
      const items = entries.map(([key, item], index) => {
        return [key, make(item, [...place, kind === 'Map' ? key : index])] as const;
      });
      if (kind === 'Map') return new Map(items);
      const values = items.map(([, value]) => value);
      return kind === 'Set' ? new Set(values) : values;
    };
    const recordOf = <T>(entries: [string, T][], place: PropertyKey[], make: MakeItem<T>): unknown => {
      // An object lists the keys that look like positions first: the errors follow the object.
      const plans = Object.fromEntries(entries);
      return Object.fromEntries(Object.keys(plans).map(key => [key, make(plans[key] as T, [...place, key])]));
    };
    const nested: MakeItem<Plan> = (item, place) => nodeOf(cls, item, wrong, place);

    const node = new cls();
    node.leaf = leafAt(plan.leaf, [...path, 'leaf']);
    node.leaves = collectionOf(plan.leaves, [...path, 'leaves'], leafAt);
    node.named = recordOf(plan.named, [...path, 'named'], leafAt);
    node.nodes = collectionOf(plan.nodes, [...path, 'nodes'], nested);
    node.byName = recordOf(plan.byName, [...path, 'byName'], nested);
    node.child = plan.child && nested(plan.child, [...path, 'child']);
    return node;
  }
  type MakeItem<T> = (item: T, path: PropertyKey[]) => unknown;

  it('have the paths of the wrong values, in their order, in the children and in the issues', async () => {
    const schema = toStandardSchema(Node);

    await fc.assert(
      fc.asyncProperty(planOf(2), async plan => {
        const wrong: PropertyKey[][] = [];
        const node = nodeOf(Node, plan, wrong);
        const errors = validateSync(node);

        expect(failedPaths(errors)).toEqual(wrong.map(path => [path.map(String), ['isInt']]));
        expect(await validate(node)).toEqual(errors);
        const { issues = [] } = await schema['~standard'].validate(node);
        expect(issues.map(issue => issue.path)).toEqual(wrong);
      }),
    );
  });

  it('have the symbol that is the key of an item of a Map in the issues, and its text in the errors', async () => {
    const key = Symbol('draft');
    class Post {
      @IsInt({ each: true }) counts = new Map([[key, 'x']]);
    }

    expect(failedPaths(validateSync(new Post()))).toEqual([[['counts', 'Symbol(draft)'], ['isInt']]]);
    const { issues = [] } = await toStandardSchema(Post)['~standard'].validate(new Post());
    expect(issues.map(issue => issue.path)).toEqual([['counts', key]]);
  });

  /** The wrong leaves that a limit lets the errors tell: no item is looked at once that many of them have failed. */
  function withinLimit(wrong: readonly PropertyKey[][], maxErrors: number): PropertyKey[][] {
    const told: PropertyKey[][] = [];
    const lookedAt = new Map<string, boolean>();
    for (const path of wrong) {
      const items: string[] = [];
      for (let index = 0; index < path.length; index++) {
        // The key of an item follows the name of each property but these two.
        if (path[index] !== 'leaf' && path[index] !== 'child') items.push(JSON.stringify(path.slice(0, ++index + 1)));
      }
      const isLookedAt = items.every(item => {
        if (!lookedAt.has(item)) lookedAt.set(item, told.length < maxErrors);
        return lookedAt.get(item);
      });
      if (isLookedAt) told.push(path);
    }
    return told;
  }

  it('are those of the first items that fail with the maxErrors option, whether the rules are async or not', async () => {
    await fc.assert(
      fc.asyncProperty(planOf(2), fc.integer({ min: 1, max: 8 }), async (plan, maxErrors) => {
        const wrong: PropertyKey[][] = [];
        const errors = validateSync(nodeOf(Node, plan, wrong), { maxErrors });
        const paths = withinLimit(wrong, maxErrors).map(path => [path.map(String), ['isInt']]);

        expect(failedPaths(errors)).toEqual(paths);
        expect(failedPaths(await validate(nodeOf(AsyncNode, plan, []), { maxErrors }))).toEqual(paths);
      }),
    );
  });
});

describe('the errors with the propertyPath option', () => {
  const properties = ['first', 'second', 'third', 'fourth', 'fifth'];
  class Form {}
  for (const property of properties) {
    // Each property fails with a key of its own, so that the errors of those that share a place can be told apart.
    registerDecorator({
      name: property,
      target: Form,
      propertyName: property,
      validator: { validate: () => false, defaultMessage: () => property },
    });
  }

  it('have a place for each property, whatever the keys are, and one error for each place', async () => {
    const schemaWith = (propertyPath: ValidatorOptions['propertyPath']): ReturnType<typeof toStandardSchema> =>
      toStandardSchema(Form, { validator: { propertyPath } });

    await fc.assert(
      fc.asyncProperty(fc.tuple(...properties.map(() => fc.array(names, { maxLength: 3 }))), async paths => {
        const propertyPath = (property: string): string[] => paths[properties.indexOf(property)] ?? [];
        // The places in the order of the first property that has them, each with its properties.
        const expected = new Map<string, string[]>();
        for (const property of properties) {
          const path = propertyPath(property);
          const place = JSON.stringify(path.length > 0 ? path : [property]);
          expected.set(place, [...(expected.get(place) ?? []), property]);
        }

        const failed = failedPaths(validateSync(new Form(), { propertyPath }));
        expect(new Map(failed.map(([path, keys]) => [JSON.stringify(path), keys]))).toEqual(expected);
        expect(failed).toHaveLength(expected.size);
        const { issues = [] } = await schemaWith(propertyPath)['~standard'].validate(new Form());
        expect(new Set(issues.map(issue => `${issue.message} ${JSON.stringify(issue.path)}`))).toEqual(
          new Set([...expected].flatMap(([place, keys]) => keys.map(key => `${key} ${place}`))),
        );
      }),
    );
  });
});

describe('the errors of a large collection', () => {
  const COUNT = 500_000;
  let checked = 0;
  const isNever = (each: true | 'record'): MemberDecorator =>
    ValidateBy(
      {
        name: 'isNever',
        validator: {
          validate: () => {
            checked++;
            return false;
          },
        },
      },
      { each },
    );
  class Holder {
    @isNever(true) items: unknown = [];
    @isNever('record') values: unknown = {};
    @ValidateNested({ each: true }) nodes: unknown = [];
    @AnyOf([isNever(true), IsInt()]) either: unknown = 1;
  }
  const numbers = Array.from({ length: COUNT }, (_, index) => index);

  beforeEach(() => {
    checked = 0;
  });

  it.each([
    ['an array', { items: numbers }],
    ['a Set', { items: new Set(numbers) }],
    ['a Map', { items: new Map(numbers.map(index => [`key${index}`, index])) }],
    ['a record', { values: Object.fromEntries(numbers.map(index => [`key${index}`, index])) }],
    ['an alternative of @AnyOf()', { either: numbers }],
  ])(
    'stop at the limit for %s, whose other items are not visited, and are all there without a limit',
    (_name, values) => {
      const holder = Object.assign(new Holder(), values);
      const [limited] = validateSync(holder);

      expect(limited?.children).toHaveLength(1_000);
      expect(checked).toBe(1_000);
      checked = 0;
      const [all] = validateSync(holder, { maxErrors: Infinity });
      expect(all?.children).toHaveLength(COUNT);
      expect(checked).toBe(COUNT);
    },
  );

  it('stop at the limit for values that are no objects, and are all there without a limit', async () => {
    const holder = Object.assign(new Holder(), { nodes: numbers });

    expect(validateSync(holder)[0]?.children).toHaveLength(1_000);
    expect((await validate(holder, { maxErrors: Infinity }))[0]?.children).toHaveLength(COUNT);
  });

  it('answer with a text that the limit keeps short', () => {
    const holder = Object.assign(new Holder(), { items: numbers });
    const errors = validateSync(holder, { validationError: { value: false } });

    expect(JSON.stringify(errors).length).toBeLessThan(100_000);
  });

  it('answer with a text that does not repeat a long key of the client for each item below it', () => {
    class Request {
      @ValidateEach([IsInt({ each: true })], { each: 'record' }) headers: unknown = {
        ['k'.repeat(100_000)]: Array(1_000).fill('x'),
      };
    }
    const errors = validateSync(new Request(), { validationError: { value: false } });

    expect(errors[0]?.children?.[0]?.children).toHaveLength(1_000);
    expect(JSON.stringify(errors).length).toBeLessThan(1_000_000);
  });
});
