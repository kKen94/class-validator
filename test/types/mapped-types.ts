// The types of the mapped types entry, with the standard decorators of TypeScript and the strict settings of the
// library.
import { IsInt, IsString, ValidateObject } from '../../src/index.js';
import { IntersectionType, OmitType, PartialType, PickType } from '../../src/mapped-types/index.js';
import type { FieldsOf, MappedType, PartialTypeOptions } from '../../src/mapped-types/index.js';
import type { Equal } from './equal.js';

declare function expectType<T>(value: T): void;
/** Compiles only when A and B are the same type. */
declare function expectEqual<A, B>(check: Equal<A, B>): void;

class User {
  @IsString() name = '';
  @IsInt() age = 0;
  password = '';

  get label(): string {
    return this.name;
  }

  greet(): string {
    return `Hello, ${this.name}`;
  }
}

abstract class Audited {
  @IsString() createdBy = '';
}

// PartialType makes every data property optional, and leaves the methods out; getters are data to the type system.
class UpdateUser extends PartialType(User) {}
expectType<{ name?: string }>(new UpdateUser());
expectEqual<
  Pick<UpdateUser, keyof UpdateUser>,
  { name?: string; age?: number; password?: string; readonly label?: string }
>(true);
const options: PartialTypeOptions = { skipNullProperties: false };
PartialType(User, options);

// PickType and OmitType take the names of data properties, and the class has those properties only.
const Picked = PickType(User, ['name', 'age']);
expectType<MappedType<{ name: string; age: number }>>(Picked);
expectEqual<InstanceType<typeof Picked>, { name: string; age: number }>(true);
const Omitted = OmitType(User, ['password', 'label']);
expectType<MappedType<{ name: string; age: number }>>(Omitted);
expectEqual<InstanceType<typeof Omitted>, { name: string; age: number }>(true);
// @ts-expect-error: User has no property email.
PickType(User, ['email']);
// @ts-expect-error: greet is a method, which a mapped type never copies.
PickType(User, ['greet']);
// @ts-expect-error: the keys are an array.
OmitType(User, 'password');

// IntersectionType merges the data properties of its classes, abstract ones included.
const Merged = IntersectionType(User, Audited);
expectType<MappedType<{ name: string; createdBy: string }>>(Merged);
expectEqual<
  InstanceType<typeof Merged>,
  { name: string; age: number; password: string; readonly label: string; createdBy: string }
>(true);
// @ts-expect-error: IntersectionType takes one class or more.
IntersectionType();
// @ts-expect-error: IntersectionType takes classes.
IntersectionType(User, { name: '' });

// A mapped type is a class without arguments, which a class extends and decorates as any other.
@ValidateObject({ validate: (user: AdminUser) => user.role !== '' })
class AdminUser extends OmitType(User, ['password']) {
  @IsString() role = 'admin';
}
expectType<{ name: string; role: string }>(new AdminUser());
expectEqual<FieldsOf<User>, { name: string; age: number; password: string; readonly label: string }>(true);

// @ValidateObject decorates classes only.
class Misplaced {
  // @ts-expect-error: a class decorator cannot decorate a property.
  @ValidateObject({ validate: () => true }) name = '';
}
expectType<object>(new Misplaced());

// A class whose constructor is protected or private is a class as any other, with the type of its instances.
abstract class Draft {
  @IsString() title = '';
  @IsInt() pages = 0;

  protected constructor() {
    this.title = 'Untitled';
  }

  publish(): void {}
}

class Stamp {
  @IsString() by = '';

  private constructor() {
    this.by = 'nobody';
  }

  static now(): Stamp {
    return new Stamp();
  }
}
void Stamp.now;

class UpdateDraft extends PartialType(Draft) {}
class DraftTitle extends PickType(Draft, ['title']) {}
class DraftPages extends OmitType(Draft, ['title']) {}
class StampedDraft extends IntersectionType(Draft, Stamp, User) {}
expectEqual<Pick<UpdateDraft, keyof UpdateDraft>, { title?: string; pages?: number }>(true);
expectEqual<Pick<DraftTitle, keyof DraftTitle>, { title: string }>(true);
expectEqual<Pick<DraftPages, keyof DraftPages>, { pages: number }>(true);
expectType<{ title: string; pages: number; by: string; name: string }>(new StampedDraft());
// @ts-expect-error: the methods are left out.
void new StampedDraft().publish;
// @ts-expect-error: the keys are those of its data properties.
PickType(Draft, ['publish']);
// @ts-expect-error: a function that returns a class is no class.
PartialType(() => Draft);
// @ts-expect-error: neither among several.
IntersectionType(User, () => Draft);

// The type arguments of a generic class are those given with it.
class Page<T> {
  items: T[] = [];
  next = 0;
}
class PageItems extends PickType(Page<User>, ['items']) {}
class StampedPage extends IntersectionType(Page<User>, Stamp) {}
expectEqual<PageItems['items'], User[]>(true);
expectEqual<StampedPage['items'], User[]>(true);
