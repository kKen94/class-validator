import { type AnyClass, IsString } from '../../src';
import { IntersectionType, OmitType, PartialType, PickType } from '../../src/mapped-types';
import {
  ClassTransformerData,
  SHARED_DATA_KEY,
  setTransformerEntries,
  transformerEntriesOf,
} from '../fixtures/class-transformer-data';

// The mapped types read what class-transformer knows of a class through the data it shares (ClassTransformerData),
// and write it on the classes they make as entries of standard decorators, which class-transformer reads as it reads
// those of its own decorators. The entries must be the ones that class-transformer resolves for the class.

class Address {}
class Location {}
const trim = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);
const upper = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.toUpperCase() : value);
const twice = ({ value }: { value: unknown }): unknown => [value, value];

class Base {
  @IsString() name: unknown;
  @IsString() email: unknown;
  @IsString() password: unknown;
  address: unknown;
  get display(): unknown {
    return this.name;
  }
}

class Child extends Base {
  nickname: unknown;
}

/** The decorators of class-transformer on Base and Child, as the shared data holds those of experimentalDecorators. */
function recordDecorators(data: ClassTransformerData): void {
  data
    .addType(Base, 'address', () => Address, {}, Object)
    .addTransform(Base, 'name', trim)
    .addExpose(Base, 'email', { name: 'email_address' })
    .addExclude(Base, 'password', { toPlainOnly: true })
    .addTransform(Base, 'display', upper)
    .addExclude(Base, undefined)
    .addType(Child, 'address', () => Location, { keepDiscriminatorProperty: true })
    .addTransform(Child, 'name', upper)
    .addTransform(Child, 'name', twice)
    .addExpose(Child, undefined, { groups: ['public'] });
}

/** The same decorators, as standard decorators keep them on each class: without the class, in the order applied. */
function entryDecorators(): void {
  setTransformerEntries(Base, [
    {
      kind: 'type',
      metadata: { propertyName: 'address', reflectedType: undefined, typeFunction: () => Address, options: {} },
    },
    { kind: 'transform', metadata: { propertyName: 'name', transformFn: trim, options: {} } },
    { kind: 'expose', metadata: { propertyName: 'email', options: { name: 'email_address' } } },
    { kind: 'exclude', metadata: { propertyName: 'password', options: { toPlainOnly: true } } },
    { kind: 'transform', metadata: { propertyName: 'display', transformFn: upper, options: {} } },
    { kind: 'exclude', metadata: { propertyName: undefined, options: {} } },
  ]);
  setTransformerEntries(Child, [
    {
      kind: 'type',
      metadata: {
        propertyName: 'address',
        reflectedType: undefined,
        typeFunction: () => Location,
        options: { keepDiscriminatorProperty: true },
      },
    },
    { kind: 'transform', metadata: { propertyName: 'name', transformFn: upper, options: {} } },
    { kind: 'transform', metadata: { propertyName: 'name', transformFn: twice, options: {} } },
    { kind: 'expose', metadata: { propertyName: undefined, options: { groups: ['public'] } } },
  ]);
}

/**
 * What class-transformer resolves for Child: the nearest type, the transforms of Child then of Base, and the strategy
 * of the @Expose() on Child, which wins over the @Exclude() on Base.
 */
const childEntries = [
  {
    kind: 'type',
    metadata: {
      propertyName: 'address',
      reflectedType: undefined,
      typeFunction: expect.any(Function),
      options: { keepDiscriminatorProperty: true },
    },
  },
  { kind: 'transform', metadata: { propertyName: 'name', transformFn: upper, options: {} } },
  { kind: 'transform', metadata: { propertyName: 'name', transformFn: twice, options: {} } },
  { kind: 'transform', metadata: { propertyName: 'name', transformFn: trim, options: {} } },
  { kind: 'expose', metadata: { propertyName: 'email', options: { name: 'email_address' } } },
  { kind: 'exclude', metadata: { propertyName: 'password', options: { toPlainOnly: true } } },
  { kind: 'expose', metadata: { propertyName: undefined, options: { groups: ['public'] } } },
];

/** The type function of the entry of a property. */
function typeOf(entries: unknown, propertyName: string): unknown {
  const found = (entries as { kind: string; metadata: { propertyName?: string; typeFunction: () => unknown } }[]).find(
    entry => entry.kind === 'type' && entry.metadata.propertyName === propertyName,
  );
  return found?.metadata.typeFunction();
}

function clearEntries(): void {
  setTransformerEntries(Base, []);
  setTransformerEntries(Child, []);
}

describe('the class-transformer decorators of the classes of mapped types', () => {
  afterEach(() => {
    ClassTransformerData.remove();
    clearEntries();
  });

  it('are none without class-transformer and without entries', () => {
    expect(Reflect.get(globalThis, SHARED_DATA_KEY)).toBeUndefined();
    expect(transformerEntriesOf(PartialType(Child))).toBeUndefined();
  });

  it('are none for a class of which class-transformer knows nothing', () => {
    ClassTransformerData.install();

    expect(transformerEntriesOf(PartialType(Child))).toBeUndefined();
  });

  it('are those that class-transformer resolves from the decorators of experimentalDecorators', () => {
    recordDecorators(ClassTransformerData.install());
    const entries = transformerEntriesOf(PartialType(Child));

    expect(entries).toEqual(childEntries);
    expect(typeOf(entries, 'address')).toBe(Location);
  });

  it('are those that class-transformer resolves from the entries of standard decorators, without class-transformer', () => {
    entryDecorators();
    const entries = transformerEntriesOf(OmitType(Child, []));

    expect(entries).toEqual(childEntries);
    expect(typeOf(entries, 'address')).toBe(Location);
  });

  it('take the entries of a class over its records, and add its transforms after those of its records', () => {
    const data = ClassTransformerData.install()
      .addType(Child, 'address', () => Address)
      .addTransform(Child, 'name', trim)
      .addExpose(Child, 'email', { name: 'mail' });
    setTransformerEntries(Child, [
      { kind: 'type', metadata: { propertyName: 'address', typeFunction: () => Location, options: {} } },
      { kind: 'transform', metadata: { propertyName: 'name', transformFn: upper, options: {} } },
    ]);
    const entries = transformerEntriesOf(PickType(Child, ['name', 'address', 'email']));

    expect(data.types.get(Child)?.size).toBe(1);
    expect(typeOf(entries, 'address')).toBe(Location);
    expect(entries).toEqual([
      { kind: 'type', metadata: { propertyName: 'address', typeFunction: expect.any(Function), options: {} } },
      { kind: 'transform', metadata: { propertyName: 'name', transformFn: trim, options: {} } },
      { kind: 'transform', metadata: { propertyName: 'name', transformFn: upper, options: {} } },
      { kind: 'expose', metadata: { propertyName: 'email', options: { name: 'mail' } } },
    ]);
  });

  it('are those of the properties that PickType and OmitType keep, with the strategy of the class', () => {
    recordDecorators(ClassTransformerData.install());

    expect(transformerEntriesOf(PickType(Child, ['email']))).toEqual([
      { kind: 'expose', metadata: { propertyName: 'email', options: { name: 'email_address' } } },
      { kind: 'expose', metadata: { propertyName: undefined, options: { groups: ['public'] } } },
    ]);
    expect(transformerEntriesOf(OmitType(Child, ['address', 'name', 'email']))).toEqual([
      { kind: 'exclude', metadata: { propertyName: 'password', options: { toPlainOnly: true } } },
      { kind: 'expose', metadata: { propertyName: undefined, options: { groups: ['public'] } } },
    ]);
    // Base excludes its properties by default: the decorator on Child gives Child another strategy.
    expect(transformerEntriesOf(PickType(Base, ['password']))).toEqual([
      { kind: 'exclude', metadata: { propertyName: 'password', options: { toPlainOnly: true } } },
      { kind: 'exclude', metadata: { propertyName: undefined, options: {} } },
    ]);
  });

  describe.each([
    ['the decorators of experimentalDecorators', 'records'],
    ['the entries of standard decorators', 'entries'],
  ] as const)('with %s', (_, source) => {
    /** `@Expose()` and `@Exclude()` on classes, given as the shared data or as entries holds them. */
    function decorate(...decorators: [cls: AnyClass, kind: 'expose' | 'exclude', propertyName?: string][]): void {
      if (source === 'records') {
        const data = ClassTransformerData.install();
        for (const [cls, kind, propertyName] of decorators) {
          if (kind === 'expose') data.addExpose(cls, propertyName);
          else data.addExclude(cls, propertyName);
        }
        return;
      }
      for (const cls of new Set(decorators.map(([cls]) => cls))) {
        const entries = decorators
          .filter(([target]) => target === cls)
          .map(([, kind, propertyName]) => ({ kind, metadata: { propertyName, options: {} } }));
        setTransformerEntries(cls, entries);
      }
    }

    it('take the strategy of the nearest ancestor with @Expose() or @Exclude() on it, as class-transformer does', () => {
      class Hidden {
        id: unknown;
        secret: unknown;
      }
      class Account extends Hidden {
        name: unknown;
      }
      class Customer extends Account {}
      class Open extends Hidden {}
      class Mixed {}
      class Neutral extends Mixed {
        note: unknown;
      }
      decorate([Hidden, 'exclude'], [Hidden, 'expose', 'id'], [Open, 'expose'], [Mixed, 'expose'], [Mixed, 'exclude']);
      const excludeAll = { kind: 'exclude', metadata: { propertyName: undefined, options: {} } };
      const exposeAll = { kind: 'expose', metadata: { propertyName: undefined, options: {} } };
      const exposeId = { kind: 'expose', metadata: { propertyName: 'id', options: {} } };

      // Account and Customer have no decorator on the class: they exclude their properties, as Hidden does.
      expect(transformerEntriesOf(PartialType(Account))).toEqual([exposeId, excludeAll]);
      expect(transformerEntriesOf(PickType(Customer, ['name']))).toEqual([excludeAll]);
      // The decorator on a class wins over that of its ancestors.
      expect(transformerEntriesOf(OmitType(Open, ['secret']))).toEqual([exposeId, exposeAll]);
      // Both decorators on Mixed give it no strategy, and Neutral takes that too.
      expect(transformerEntriesOf(PartialType(Neutral))).toEqual([exposeAll, excludeAll]);
      expect(transformerEntriesOf(IntersectionType(Customer, Hidden))).toEqual([exposeId, excludeAll]);
    });

    it('stop at a class with both @Expose() and @Exclude() on it, whatever its ancestors have', () => {
      class Hidden {
        id: unknown;
      }
      class Mixed extends Hidden {}
      class Neutral extends Mixed {}
      class Plain {}
      decorate([Hidden, 'exclude'], [Mixed, 'expose'], [Mixed, 'exclude']);

      // Mixed and Neutral follow the strategy of the options, as Plain does, and not the @Exclude() on Hidden.
      expect(transformerEntriesOf(PartialType(Neutral))).toEqual([
        { kind: 'expose', metadata: { propertyName: undefined, options: {} } },
        { kind: 'exclude', metadata: { propertyName: undefined, options: {} } },
      ]);
      expect(() => IntersectionType(Neutral, Plain)).not.toThrow();
      expect(() => IntersectionType(Hidden, Neutral)).toThrow(
        new TypeError(
          'IntersectionType(Hidden, Neutral): Hidden excludes its properties by default (@Exclude() on the class) and ' +
            'Neutral does not.',
        ),
      );
    });

    it('refuse an intersection that disagrees with the strategy of an ancestor, and name it', () => {
      class Hidden {}
      class Account extends Hidden {}
      class Shown {}
      class Article extends Shown {}
      class Plain {}
      class Mixed {}
      class Neutral extends Mixed {}
      decorate([Hidden, 'exclude'], [Shown, 'expose'], [Mixed, 'expose'], [Mixed, 'exclude']);

      expect(() => IntersectionType(Account, Plain)).toThrow(
        new TypeError(
          'IntersectionType(Account, Plain): Account excludes its properties by default (@Exclude() on its ancestor ' +
            'Hidden) and Plain does not.',
        ),
      );
      expect(() => IntersectionType(Neutral, Article)).toThrow(
        new TypeError(
          'IntersectionType(Neutral, Article): Article exposes its properties by default (@Expose() on its ancestor ' +
            'Shown) and Neutral does not.',
        ),
      );
      // The two decorators of Mixed give Neutral the strategy of a class without them.
      expect(() => IntersectionType(Plain, Neutral)).not.toThrow();
    });
  });

  it('exclude a property in every direction where the class or one of its ancestors excludes it', () => {
    class Parent {
      password: unknown;
      role: unknown;
      token: unknown;
      secret: unknown;
      session: unknown;
    }
    class Child extends Parent {}
    ClassTransformerData.install()
      // Each class excludes it in one direction: class-transformer leaves it out in both.
      .addExclude(Parent, 'password', { toPlainOnly: true })
      .addExclude(Child, 'password', { toClassOnly: true })
      // Child narrows the exclusion to plain objects, but the one of Parent still applies in both directions.
      .addExclude(Parent, 'role')
      .addExclude(Child, 'role', { toPlainOnly: true })
      // Both options together apply in both directions.
      .addExclude(Parent, 'token', { toPlainOnly: true })
      .addExclude(Child, 'token', { toClassOnly: true, toPlainOnly: true })
      .addExclude(Parent, 'secret', { toPlainOnly: true });
    // An entry without options applies in both directions.
    setTransformerEntries(Parent, [{ kind: 'exclude', metadata: { propertyName: 'session' } }]);

    expect(transformerEntriesOf(PartialType(Child))).toEqual([
      { kind: 'exclude', metadata: { propertyName: 'password', options: {} } },
      { kind: 'exclude', metadata: { propertyName: 'role', options: {} } },
      { kind: 'exclude', metadata: { propertyName: 'token', options: { toClassOnly: true, toPlainOnly: true } } },
      { kind: 'exclude', metadata: { propertyName: 'secret', options: { toPlainOnly: true } } },
      { kind: 'exclude', metadata: { propertyName: 'session' } },
    ]);
  });

  it('expose a property in each direction with the @Expose() that class-transformer takes there', () => {
    class Parent {
      nick: unknown;
      title: unknown;
      code: unknown;
      phone: unknown;
      label: unknown;
    }
    class Child extends Parent {}
    ClassTransformerData.install()
      // Each class exposes it in one direction, with the same options: one @Expose() stands for both.
      .addExpose(Parent, 'nick', { groups: ['admin'], toClassOnly: true })
      .addExpose(Child, 'nick', { groups: ['admin'], toPlainOnly: true })
      // To a class, the one of Parent applies; to a plain object, the one of Child, which gives the same name.
      .addExpose(Parent, 'title', { name: 'heading' })
      .addExpose(Child, 'title', { name: 'heading', since: undefined, toPlainOnly: true })
      // The nearest one applies in both directions.
      .addExpose(Parent, 'code', { name: 'old_code' })
      .addExpose(Child, 'code', { name: 'new_code' })
      // A direction without @Expose(): the one of the other direction keeps its limit.
      .addExpose(Parent, 'phone', { name: 'phone_in', toClassOnly: true })
      .addExpose(Parent, 'label', { name: 'label_out', toPlainOnly: true });

    expect(transformerEntriesOf(PartialType(Child))).toEqual([
      { kind: 'expose', metadata: { propertyName: 'nick', options: { groups: ['admin'] } } },
      { kind: 'expose', metadata: { propertyName: 'title', options: { name: 'heading' } } },
      { kind: 'expose', metadata: { propertyName: 'code', options: { name: 'new_code' } } },
      { kind: 'expose', metadata: { propertyName: 'phone', options: { name: 'phone_in', toClassOnly: true } } },
      { kind: 'expose', metadata: { propertyName: 'label', options: { name: 'label_out', toPlainOnly: true } } },
    ]);
  });

  it('refuse a property with a different @Expose() in each direction, unless another class replaces it', () => {
    class Contact {
      email: unknown;
      name: unknown;
    }
    class ContactInput extends Contact {}
    class Phones {
      phone: unknown;
      fax: unknown;
    }
    class PhonesInput extends Phones {}
    class Audit {
      email: unknown;
    }
    ClassTransformerData.install()
      .addExpose(Contact, 'email', { name: 'email_in', toClassOnly: true })
      .addExpose(ContactInput, 'email', { name: 'email_out', toPlainOnly: true })
      .addExpose(Phones, 'phone', { name: 'phone' })
      .addExpose(PhonesInput, 'phone', { name: 'phone', groups: ['admin'], toPlainOnly: true })
      .addExpose(Phones, 'fax', { groups: ['admin'], toClassOnly: true })
      .addExpose(PhonesInput, 'fax', { name: 'fax', toPlainOnly: true })
      .addExpose(Audit, 'email', { name: 'mail' });
    const split = (helper: string, cls: string, property: string): TypeError =>
      new TypeError(
        `${helper}: ${cls} gives ${property} one @Expose() to transform to a class and another to transform to a ` +
          'plain object, and a mapped type can copy only one. Give it one @Expose() for both directions, or leave it ' +
          'out with PickType or OmitType first.',
      );

    expect(() => PartialType(ContactInput)).toThrow(split('PartialType(ContactInput)', 'ContactInput', 'email'));
    expect(() => PickType(PhonesInput, ['phone'])).toThrow(
      split("PickType(PhonesInput, ['phone'])", 'PhonesInput', 'phone'),
    );
    expect(() => PickType(PhonesInput, ['fax'])).toThrow(split("PickType(PhonesInput, ['fax'])", 'PhonesInput', 'fax'));
    expect(() => IntersectionType(Audit, ContactInput)).toThrow(
      split('IntersectionType(Audit, ContactInput)', 'ContactInput', 'email'),
    );
    expect(transformerEntriesOf(PickType(ContactInput, ['name']))).toBeUndefined();
    // In an intersection, the @Expose() of a later class replaces the two.
    expect(transformerEntriesOf(IntersectionType(ContactInput, Audit))).toEqual([
      { kind: 'expose', metadata: { propertyName: 'email', options: { name: 'mail' } } },
    ]);
  });

  it('leave out the getters, which a mapped type never copies', () => {
    recordDecorators(ClassTransformerData.install());

    expect(JSON.stringify(transformerEntriesOf(PartialType(Base)))).not.toContain('display');
  });

  it('come, for each property and kind, from the last class of an intersection that has some', () => {
    class Audit {
      name: unknown;
      createdAt: unknown;
    }
    ClassTransformerData.install()
      .addTransform(Base, 'name', trim)
      .addType(Base, 'address', () => Address)
      .addTransform(Audit, 'name', upper)
      .addTransform(Audit, 'name', twice)
      .addType(Audit, 'createdAt', () => Date);

    expect(transformerEntriesOf(IntersectionType(Base, Audit))).toEqual([
      { kind: 'type', metadata: { propertyName: 'address', typeFunction: expect.any(Function), options: {} } },
      { kind: 'transform', metadata: { propertyName: 'name', transformFn: upper, options: {} } },
      { kind: 'transform', metadata: { propertyName: 'name', transformFn: twice, options: {} } },
      { kind: 'type', metadata: { propertyName: 'createdAt', typeFunction: expect.any(Function), options: {} } },
    ]);
    expect(transformerEntriesOf(IntersectionType(Audit, Base))).toEqual(
      expect.arrayContaining([
        { kind: 'transform', metadata: { propertyName: 'name', transformFn: trim, options: {} } },
      ]),
    );
  });

  it('take the @Type() of the last class of an intersection that gives one to a property', () => {
    class Home {
      address: unknown;
    }
    class Office {
      address: unknown;
    }
    ClassTransformerData.install()
      .addType(Home, 'address', () => Address)
      .addType(Office, 'address', () => Location);

    expect(typeOf(transformerEntriesOf(IntersectionType(Home, Office)), 'address')).toBe(Location);
    expect(typeOf(transformerEntriesOf(IntersectionType(Office, Home)), 'address')).toBe(Address);
  });

  it('refuse an intersection of classes that treat their properties differently by default', () => {
    class Exposed {}
    class Excluded {}
    class Plain {}
    class AlsoExposed {}
    ClassTransformerData.install()
      .addExpose(Exposed, undefined)
      .addExpose(AlsoExposed, undefined, { since: 2 })
      .addExclude(Excluded, undefined);

    expect(() => IntersectionType(Exposed, Plain)).toThrow(
      new TypeError(
        'IntersectionType(Exposed, Plain): Exposed exposes its properties by default (@Expose() on the class) and ' +
          'Plain does not.',
      ),
    );
    expect(() => IntersectionType(Plain, Excluded)).toThrow(
      new TypeError(
        'IntersectionType(Plain, Excluded): Excluded excludes its properties by default (@Exclude() on the class) ' +
          'and Plain does not.',
      ),
    );
    expect(() => IntersectionType(Exposed, Excluded)).toThrow(
      'IntersectionType(Exposed, Excluded): Exposed exposes its properties by default',
    );
    expect(transformerEntriesOf(IntersectionType(Exposed, AlsoExposed))).toEqual([
      { kind: 'expose', metadata: { propertyName: undefined, options: {} } },
    ]);
  });

  it('refuse shared data and entries of a shape that this version does not know', () => {
    const message =
      '@kken94/class-transformer keeps its metadata in a shape that this version of @kken94/class-validator does not ' +
      'know: use versions of the two packages released together.';
    const maps = { types: new Map(), transforms: new Map(), exposes: new Map(), excludes: new Map() };
    class MetadataStorage {
      readonly typeMetadatas = new Map();
    }
    for (const shape of [
      { version: 2, ...maps },
      { version: 1, ...maps, excludes: undefined },
      new MetadataStorage(),
      'v1',
    ]) {
      Reflect.set(globalThis, SHARED_DATA_KEY, shape);
      expect(() => PartialType(Child)).toThrow(new TypeError(message));
    }
    ClassTransformerData.remove();
    for (const entries of [
      [{ kind: 'serialize', metadata: { propertyName: 'name' } }],
      [{ kind: 7, metadata: { propertyName: 'name' } }],
      [{ kind: 'type', metadata: null }],
      [{ kind: 'transform', metadata: { options: {} } }],
      [{ kind: 'type', metadata: { propertyName: 7 } }],
      [{ kind: 'expose', metadata: { propertyName: null } }],
      [null],
    ]) {
      setTransformerEntries(Child, entries as never);
      expect(() => PickType(Child, ['name'])).toThrow(new TypeError(message));
    }
    setTransformerEntries(Child, { length: 0 } as never);
    expect(() => PickType(Child, ['name'])).toThrow(new TypeError(message));
  });
});
