import {
  Discriminator,
  Exclude,
  Expose,
  Transform,
  Type,
  instanceToPlain,
  plainToInstance,
} from '@kken94/class-transformer';
import type { ClassTransformOptions } from '@kken94/class-transformer';
import { type AnyClass, IsString } from '../../src';
import { IntersectionType, OmitType, PartialType, PickType } from '../../src/mapped-types';
import {
  EARLIER_ENTRIES_KEY,
  EARLIER_SHARED_DATA_KEY,
  ENTRIES_KEY,
  SHARED_DATA_KEY,
  setMetadata,
  transformerEntriesOf,
  withGlobal,
} from '../fixtures/class-transformer-data';

// The mapped types read what class-transformer knows of a class where it shares it, and write it on the classes they
// make as entries of standard decorators, which class-transformer reads as it reads those of its own decorators.
// class-transformer must then treat a class of a mapped type as it treats the class it comes from.

type DataClass = new () => object;

const trim = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);
const upper = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.toUpperCase() : value);
const bracket = ({ value }: { value: unknown }): unknown => `[${String(value)}]`;

const NOT_KNOWN = new TypeError(
  '@kken94/class-transformer keeps its metadata in a shape that this version of @kken94/class-validator does not ' +
    'know: use versions of the two packages released together.',
);

/** What class-transformer writes for a new instance of a class, and what it makes of a plain object. */
function transformed(
  cls: DataClass,
  plain: object,
  options?: ClassTransformOptions,
): { toPlain: Record<string, unknown>; toClass: Record<string, unknown> } {
  return { toPlain: instanceToPlain(new cls(), options), toClass: { ...plainToInstance(cls, plain, options) } };
}

/** The kind, the property and the options of each entry of a class. */
function entriesOf(cls: AnyClass): unknown[] {
  return (transformerEntriesOf(cls) ?? []).map(({ kind, metadata }) => [kind, metadata.propertyName, metadata.options]);
}

describe('the class-transformer decorators of the classes of mapped types', () => {
  class Address {
    @IsString() city = 'Rome';
  }
  class Location extends Address {
    @IsString() country = 'Italy';
  }
  class Base {
    @IsString() @Transform(trim) name: unknown = ' ada ';
    @IsString() @Expose({ name: 'email_address' }) email: unknown = 'ada@example.com';
    @IsString() @Exclude({ toPlainOnly: true }) password: unknown = 'secret';
    @Type(() => Address) address: unknown = new Address();

    @Expose()
    @Transform(upper)
    get display(): unknown {
      return this.email;
    }
  }
  class Child extends Base {
    @Transform(upper) @Transform(bracket) override name: unknown = ' bob ';
    @Type(() => Location) override address: unknown = new Location();
    nickname: unknown = 'b';
  }
  const plain = { name: ' eve ', email_address: 'eve@example.com', password: 'x', address: { city: 'Oslo' } };

  it('are none for a class of which class-transformer knows nothing, and without class-transformer', () => {
    class Unknown {
      name: unknown;
    }

    expect(transformerEntriesOf(PartialType(Unknown))).toBeUndefined();
    withGlobal(SHARED_DATA_KEY, undefined, () => {
      expect(transformerEntriesOf(PartialType(Unknown))).toBeUndefined();
    });
  });

  it('make class-transformer treat the class as the one it comes from, whose decorators and ancestors it has', () => {
    const { toPlain, toClass } = transformed(Child, plain);
    // A mapped type never copies a getter.
    const { display, ...written } = toPlain;

    expect(display).toBe('ADA@EXAMPLE.COM');
    // The functions of Base run first, then those of Child from the bottom up.
    expect(written).toMatchObject({ name: '[BOB]', email_address: 'ada@example.com' });
    expect(toClass).toMatchObject({ name: '[EVE]', email: 'eve@example.com', password: 'x' });
    expect(toClass.address).toBeInstanceOf(Location);
    for (const derived of [PartialType(Child), OmitType(Child, []), IntersectionType(Child)]) {
      expect(transformed(derived, plain)).toStrictEqual({ toPlain: written, toClass });
    }
  });

  it('are the top @Type() of the nearest class that has one', () => {
    class Person {
      @Type(() => Location) @Type(() => Address) home: unknown = new Location();
    }
    class Guest extends Person {}

    expect(transformerEntriesOf(PartialType(Guest))).toHaveLength(1);
    for (const cls of [Guest, PartialType(Guest)]) {
      expect(plainToInstance(cls as new () => Person, { home: {} }).home).toBeInstanceOf(Location);
    }
  });

  it('are those of the properties that PickType and OmitType keep', () => {
    expect(entriesOf(PickType(Child, ['email']))).toEqual([['expose', 'email', { name: 'email_address' }]]);
    expect(entriesOf(OmitType(Child, ['address', 'name', 'email']))).toEqual([
      ['exclude', 'password', { toPlainOnly: true }],
    ]);
    expect(entriesOf(PickType(Child, ['nickname']))).toEqual([]);
  });

  it('are all the @Expose() of a property, each for its groups and versions', () => {
    class Report {
      @Expose({ name: 'body', groups: ['reader'] })
      @Expose({ name: 'body_v2', since: 2, groups: ['writer'] })
      @Expose({ name: 'raw', groups: ['admin'] })
      text = 'text';
    }
    const derived = PartialType(Report) as DataClass;

    expect(entriesOf(derived)).toHaveLength(3);
    for (const [options, name] of [
      [{ groups: ['reader'] }, 'body'],
      [{ groups: ['writer'], version: 3 }, 'body_v2'],
      [{ groups: ['admin'], version: 1 }, 'raw'],
    ] as const) {
      const scope: ClassTransformOptions = { ...options, groups: [...options.groups] };
      expect(instanceToPlain(new Report(), scope)).toEqual({ [name]: 'text' });
      expect(instanceToPlain(new derived(), scope)).toEqual({ [name]: 'text' });
      expect(plainToInstance(derived, { [name]: 'sent' }, scope)).toEqual({ text: 'sent' });
    }
    expect(instanceToPlain(new derived(), { groups: ['guest'] })).toEqual({});
  });

  it('are, in each direction, the @Expose() of the nearest class that has one there', () => {
    class Contact {
      @Expose({ name: 'email_in', toClassOnly: true }) email = 'a';
      @Expose({ name: 'phone' }) phone = 'b';
      @Expose({ name: 'old_code' }) code = 'c';
      @Expose({ name: 'fax_in', toClassOnly: true }) fax = 'd';
      @Expose({ name: 'site' }) site = 'e';
    }
    class ContactCard extends Contact {
      @Expose({ name: 'email_out', toPlainOnly: true }) override email = 'a';
      @Expose({ name: 'telephone', toPlainOnly: true }) override phone = 'b';
      @Expose({ name: 'new_code' }) override code = 'c';
      @Expose({ name: 'site_in', toClassOnly: true }) override site = 'e';
    }
    const derived = OmitType(ContactCard, []) as DataClass;

    expect(entriesOf(PickType(ContactCard, ['email']))).toEqual([
      // Taken as they are.
      ['expose', 'email', { name: 'email_out', toPlainOnly: true }],
      ['expose', 'email', { name: 'email_in', toClassOnly: true }],
    ]);
    expect(entriesOf(PickType(ContactCard, ['phone']))).toEqual([
      ['expose', 'phone', { name: 'telephone', toPlainOnly: true }],
      // Taken for the direction that the nearer class leaves to it.
      ['expose', 'phone', { name: 'phone', toClassOnly: true, toPlainOnly: false }],
    ]);
    expect(entriesOf(PickType(ContactCard, ['site']))).toEqual([
      ['expose', 'site', { name: 'site_in', toClassOnly: true }],
      ['expose', 'site', { name: 'site', toClassOnly: false, toPlainOnly: true }],
    ]);
    expect(entriesOf(PickType(ContactCard, ['code']))).toEqual([['expose', 'code', { name: 'new_code' }]]);
    const sent = { email_in: '1', phone: '2', new_code: '3', fax_in: '4', site_in: '5' };
    expect(transformed(derived, sent)).toEqual({
      // An @Expose() for the other direction only leaves the property its own name.
      toPlain: { email_out: 'a', telephone: 'b', new_code: 'c', fax: 'd', site: 'e' },
      toClass: { email: '1', phone: '2', code: '3', fax: '4', site: '5' },
    });
    expect(transformed(ContactCard, sent)).toEqual(transformed(derived, sent));
  });

  it('keep the order of the properties, so that of two with one name the same one is written', () => {
    class Draft {
      @Type(() => String) note = 'note';
      @Expose({ name: 'text' }) title = 'title';
    }
    class Letter extends Draft {
      // The @Expose() of the class comes after those of its ancestors, whatever other decorators the property has there.
      @Expose({ name: 'text' }) override note = 'note';
    }
    class Memo extends Letter {
      // One of a property that an ancestor exposes keeps the place of that one.
      @Expose({ name: 'text' }) override title = 'title';
    }
    class Request {
      // Only the direction in which the objects are written counts.
      @Expose({ name: 'text', toClassOnly: true }) title = 'title';
      @Expose({ name: 'text' }) note = 'note';
    }
    class Reply extends Request {
      @Expose({ name: 'text' }) override title = 'title';
    }

    // Only the exposed properties, in the order of the decorators rather than of the keys of the instance.
    const options = { strategy: 'excludeAll' } as const;

    for (const cls of [Letter, Memo, Reply]) {
      expect(instanceToPlain(new (OmitType(cls, []))(), options)).toEqual(instanceToPlain(new cls(), options));
    }
    expect(instanceToPlain(new Letter(), options)).toEqual({ text: 'note' });
    expect(instanceToPlain(new Draft(), options)).toEqual({ text: 'title' });
    expect(instanceToPlain(new Reply(), options)).toEqual({ text: 'title' });
  });

  it('are every @Exclude() of the class and of its ancestors, theirs first', () => {
    class Parent {
      @Exclude({ toPlainOnly: true }) password = 'a';
      @Exclude() role = 'b';
      @Exclude({ if: ({ value }) => value === 'hidden' }) note = 'hidden';
    }
    class Account extends Parent {
      @Exclude({ toClassOnly: true }) override password = 'a';
      @Exclude({ toPlainOnly: true }) override role = 'b';
      @Exclude({ if: ({ value }) => value === 'private' }) override note = 'hidden';
    }
    const derived = PartialType(Account) as DataClass;

    expect(entriesOf(derived).slice(0, 4)).toEqual([
      ['exclude', 'password', { toPlainOnly: true }],
      ['exclude', 'password', { toClassOnly: true }],
      ['exclude', 'role', {}],
      ['exclude', 'role', { toPlainOnly: true }],
    ]);
    for (const note of ['hidden', 'private', 'shown']) {
      const sent = { password: 'x', role: 'x', note };
      expect(transformed(derived, sent)).toEqual(transformed(Account, sent));
    }
    expect(instanceToPlain(new derived())).toEqual({});
  });

  it('never have the @Discriminator() of the class: a mapped type is none of its subtypes', () => {
    @Discriminator({
      property: 'kind',
      subTypes: () => [
        { name: 'circle', value: Circle },
        { name: 'square', value: Square },
      ],
    })
    abstract class Shape {
      @IsString() label = 'shape';
    }
    class Circle extends Shape {
      @Type(() => Number) radius = 1;
    }
    class Square extends Shape {}
    const derived = PartialType(Circle) as DataClass;

    expect(instanceToPlain(new Circle())).toEqual({ label: 'shape', radius: 1, kind: 'circle' });
    expect(instanceToPlain(new derived())).toEqual({ label: 'shape', radius: 1 });
    expect(plainToInstance(derived, { kind: 'square', radius: '2' })).toMatchObject({ radius: 2 });
    expect(entriesOf(PartialType(Square))).toEqual([]);
  });

  describe('on the classes themselves', () => {
    @Exclude()
    class Hidden {
      @Expose() id = 1;
      secret = 'a';
    }
    class Account extends Hidden {
      name = 'b';
    }
    class Customer extends Account {}
    @Expose()
    class Open extends Hidden {}
    @Expose()
    @Exclude()
    class Mixed extends Hidden {
      note = 'c';
    }
    class Neutral extends Mixed {}
    @Expose()
    class Shown {
      title = 'd';
    }
    class Article extends Shown {}
    class Plain {
      text = 'e';
    }

    it('are those of the nearest class with any, as class-transformer takes them', () => {
      // Account and Customer have none: they exclude their properties, as Hidden does.
      expect(entriesOf(PartialType(Account))).toEqual([
        ['expose', 'id', {}],
        ['exclude', undefined, {}],
      ]);
      expect(entriesOf(PickType(Customer, ['name']))).toEqual([['exclude', undefined, {}]]);
      // The one on a class wins over that of its ancestors, and both together give no strategy.
      expect(entriesOf(OmitType(Open, ['secret']))).toEqual([
        ['expose', 'id', {}],
        ['expose', undefined, {}],
      ]);
      expect(entriesOf(PickType(Neutral, ['note']))).toHaveLength(2);
      expect(entriesOf(IntersectionType(Customer, Hidden))).toEqual([
        ['expose', 'id', {}],
        ['exclude', undefined, {}],
      ]);
      const sent = { id: 2, secret: 'x', name: 'x', note: 'x' };
      for (const cls of [Hidden, Account, Customer, Open, Mixed, Neutral]) {
        for (const options of [{}, { strategy: 'excludeAll' }, { strategy: 'exposeAll' }] as const) {
          expect(transformed(OmitType(cls as DataClass, []), sent, options)).toEqual(transformed(cls, sent, options));
        }
      }
    });

    it('refuse an intersection of classes that treat their properties differently by default', () => {
      const cases: [run: () => unknown, message: string][] = [
        [
          () => IntersectionType(Shown, Plain),
          'IntersectionType(Shown, Plain): Shown exposes its properties by default (@Expose() on the class) and Plain ' +
            'does not.',
        ],
        [
          () => IntersectionType(Plain, Hidden),
          'IntersectionType(Plain, Hidden): Hidden excludes its properties by default (@Exclude() on the class) and ' +
            'Plain does not.',
        ],
        [
          () => IntersectionType(Shown, Hidden),
          'IntersectionType(Shown, Hidden): Shown exposes its properties by default (@Expose() on the class) and ' +
            'Hidden does not.',
        ],
        [
          () => IntersectionType(Account, Plain),
          'IntersectionType(Account, Plain): Account excludes its properties by default (@Exclude() on its ancestor ' +
            'Hidden) and Plain does not.',
        ],
        [
          () => IntersectionType(Neutral, Article),
          'IntersectionType(Neutral, Article): Article exposes its properties by default (@Expose() on its ancestor ' +
            'Shown) and Neutral does not.',
        ],
        [
          () => IntersectionType(Hidden, Neutral),
          'IntersectionType(Hidden, Neutral): Hidden excludes its properties by default (@Exclude() on the class) and ' +
            'Neutral does not.',
        ],
      ];
      for (const [run, message] of cases) expect(run).toThrow(new TypeError(message));
      // The two decorators of Mixed give Neutral the strategy of a class without them.
      expect(() => IntersectionType(Plain, Neutral)).not.toThrow();
    });

    it('refuse an intersection of classes that do so in different transformations, which would open one of them', () => {
      @Exclude({ toPlainOnly: true })
      class Profile {
        theme = 'dark';
      }
      @Exclude()
      class Member {
        isAdmin = false;
      }
      @Exclude()
      class Other {
        level = 1;
      }
      @Exclude({ groups: ['web'], toPlainOnly: true })
      class Web {}
      @Exclude({ groups: ['web'], toPlainOnly: true })
      class Page {}
      const error = (first: string, second: string): TypeError =>
        new TypeError(
          `IntersectionType(${first}, ${second}): the @Expose() and @Exclude() on ${first} and those on ${second} are ` +
            'for different transformations, by their toClassOnly, toPlainOnly, groups, since or until.',
        );

      // With the decorator of Profile alone, a client could set isAdmin.
      expect(() => IntersectionType(Profile, Member)).toThrow(error('Profile', 'Member'));
      expect(() => IntersectionType(Member, Profile)).toThrow(error('Member', 'Profile'));
      expect(() => IntersectionType(Profile, Web)).toThrow(error('Profile', 'Web'));
      @Expose({ groups: ['a'] })
      @Expose({ groups: ['b'] })
      class Letters {}
      @Expose({ groups: ['b'] })
      @Expose({ groups: ['a'] })
      class Reversed {}
      // The order of the decorators makes no difference.
      expect(() => IntersectionType(Letters, Reversed)).not.toThrow();
      expect(entriesOf(IntersectionType(Web, Page))).toEqual([
        ['exclude', undefined, { groups: ['web'], toPlainOnly: true }],
      ]);
      expect(plainToInstance(IntersectionType(Member, Other) as DataClass, { isAdmin: true, level: 9 })).toEqual({
        isAdmin: false,
        level: 1,
      });
    });

    it('refuse a class whose own are for some transformations only, when an ancestor has the others', () => {
      @Expose({ groups: ['admin'] })
      class Audited extends Hidden {}
      class Deeper extends Audited {}
      @Expose({ groups: ['admin'] })
      @Expose()
      class Always extends Hidden {}
      @Exclude({ toPlainOnly: true })
      class Alone {
        code = 1;
      }
      const error = (helper: string): TypeError =>
        new TypeError(
          `${helper}: the @Expose() or @Exclude() on Audited is for some transformations only, and the others take the ` +
            'one on Hidden, which one class cannot say. Give Audited one without toClassOnly, toPlainOnly, groups, ' +
            'since or until.',
        );

      expect(() => PartialType(Audited)).toThrow(error('PartialType(Audited)'));
      expect(() => PickType(Deeper, ['id'])).toThrow(error("PickType(Deeper, ['id'])"));
      expect(() => OmitType(Deeper, ['id', 'x' as 'id'])).toThrow(error("OmitType(Deeper, ['id', 'x'])"));
      expect(entriesOf(PartialType(Always)).slice(1)).toHaveLength(2);
      expect(entriesOf(PartialType(Alone))).toEqual([['exclude', undefined, { toPlainOnly: true }]]);
    });
  });

  it('come, for each property and kind, from the last class of an intersection that has some', () => {
    class Home {
      @Transform(trim) name = ' a ';
      @Type(() => Address) @Expose({ name: 'home' }) address: unknown = new Address();
    }
    class Office {
      @Transform(upper) @Transform(bracket) name = ' b ';
      @Type(() => Location) address: unknown = new Location();
      @Type(() => Date) since = new Date(0);
    }
    const both = IntersectionType(Home, Office) as DataClass;

    const kindsOf = (property: string): unknown[] =>
      (transformerEntriesOf(both) ?? [])
        .filter(({ metadata }) => metadata.propertyName === property)
        .map(({ kind }) => kind);
    expect(kindsOf('name')).toEqual(['transform', 'transform']);
    expect(kindsOf('address')).toEqual(['type', 'expose']);
    expect(kindsOf('since')).toEqual(['type']);
    const { name, address } = plainToInstance(both, { name: 'x', home: {} }) as Record<string, unknown>;
    expect(name).toBe('[X]');
    expect(address).toBeInstanceOf(Location);
    const reversed = plainToInstance(IntersectionType(Office, Home) as DataClass, { name: ' x ', home: {} });
    expect(reversed).toMatchObject({ name: 'x' });
    expect((reversed as { address: unknown }).address).not.toBeInstanceOf(Location);
  });

  describe('in a shape that this version does not know', () => {
    class Subject {
      @IsString() name = 'a';
    }

    it('are refused when only class-transformer 1.x is loaded', () => {
      const maps = { types: new Map(), transforms: new Map(), exposes: new Map(), excludes: new Map() };
      withGlobal(SHARED_DATA_KEY, undefined, () => {
        withGlobal(EARLIER_SHARED_DATA_KEY, { version: 1, revision: 0, ...maps }, () => {
          expect(() => PartialType(Subject)).toThrow(NOT_KNOWN);
        });
      });
    });

    it('are refused on a class that class-transformer 1.x decorated, next to the 2.x that is loaded', () => {
      class Recorded {
        name = 'a';
      }
      class Entered {
        name = 'a';
      }
      class Inheriting extends Recorded {}
      const excludes = new Map([[Recorded, new Map([['name', { options: {} }]])]]);
      const earlier = { version: 1, revision: 1, types: new Map(), excludes };
      setMetadata(Entered, EARLIER_ENTRIES_KEY, [{ kind: 'exclude', metadata: { propertyName: 'name' } }]);

      withGlobal(EARLIER_SHARED_DATA_KEY, earlier, () => {
        for (const cls of [Recorded, Entered, Inheriting]) expect(() => PartialType(cls)).toThrow(NOT_KNOWN);
        expect(() => PartialType(Subject)).not.toThrow();
      });
    });

    it('are refused as shared data', () => {
      const entries = new WeakMap();
      for (const shape of [{ version: 3, entries }, { version: 2 }, { version: 2, entries: {} }, null, 'v2']) {
        withGlobal(SHARED_DATA_KEY, shape, () => {
          expect(() => PartialType(Subject)).toThrow(NOT_KNOWN);
        });
      }
    });

    it('are refused as entries, of the shared data or of the class', () => {
      const wrong: unknown[] = [
        [{ kind: 'serialize', metadata: { propertyName: 'name', options: {} } }],
        [{ kind: 7, metadata: { propertyName: 'name', options: {} } }],
        [{ kind: 'expose', metadata: null }],
        [{ kind: 'expose', metadata: { propertyName: 'name' } }],
        [{ kind: 'type', metadata: { propertyName: undefined, options: {} } }],
        [{ kind: 'transform', metadata: { propertyName: 7, options: {} } }],
        [{ kind: 'expose', metadata: { propertyName: 7, options: {} } }],
        [{ kind: 'expose', metadata: { propertyName: 'name', options: {} } }, null],
        [{ kind: 'discriminator', metadata: { propertyName: 'name', options: {} } }],
        [null],
        { length: 0 },
      ];
      for (const entries of wrong) {
        class Entered {
          name = 'a';
        }
        setMetadata(Entered, ENTRIES_KEY, entries);
        expect(() => PickType(Entered, ['name'])).toThrow(NOT_KNOWN);
        withGlobal(SHARED_DATA_KEY, { version: 2, revision: 0, entries: new Map([[Subject, entries]]) }, () => {
          expect(() => PickType(Subject, ['name'])).toThrow(NOT_KNOWN);
        });
      }
    });
  });
});
