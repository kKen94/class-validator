import {
  Allow,
  AllowIf,
  ArrayMaxSize,
  IsArray,
  IsDefined,
  IsInt,
  IsNotEmpty,
  IsNullable,
  IsOptional,
  IsString,
  IsUndefinable,
  MaxLength,
  MinLength,
  ValidateIf,
  ValidateNested,
} from '../../src';
import { JSONSchema, targetConstructorToSchema } from '../../src/json-schema';
import { IntersectionType, OmitType, PartialType, PickType } from '../../src/mapped-types';
import { errorsOf, failuresOf } from '../fixtures/failures';

class Draft {
  @IsOptional() @IsString() title?: unknown;
}

describe('the conditions of an inherited property', () => {
  it('hold in a subclass that adds no rule to the property', async () => {
    class Article extends Draft {
      @IsString() author: unknown = 'Ada';
    }

    expect(await errorsOf(() => new Article())).toEqual([]);
    expect(await errorsOf(() => Object.assign(new Article(), { title: null }))).toEqual([]);
  });

  it('do not hold in a subclass that adds a rule to it, whose other rules still add up', async () => {
    class Article extends Draft {
      @IsNotEmpty() override title: unknown = undefined;
    }

    expect(failuresOf(await errorsOf(() => new Article()))).toEqual(['title: isString', 'title: isNotEmpty']);
    expect(failuresOf(await errorsOf(() => Object.assign(new Article(), { title: 1 })))).toEqual(['title: isString']);
    expect(await errorsOf(() => new Draft())).toEqual([]);
  });

  it('do not hold whatever the condition of the parent and the rule of the subclass are', async () => {
    class Base {
      @IsNullable() @IsString() nullable: unknown = null;
      @IsUndefinable() @IsString() undefinable: unknown;
      @ValidateIf(() => false) @IsString() conditional: unknown;
      @IsOptional() @ValidateNested() nested: unknown;
      @IsOptional() @IsString() allowed: unknown;
    }
    class Child extends Base {
      @MaxLength(5) override nullable: unknown = null;
      @IsDefined() override undefinable: unknown = undefined;
      @MaxLength(5) override conditional: unknown = undefined;
      @ValidateNested() override nested: unknown = undefined;
      @Allow() override allowed: unknown = undefined;
    }

    expect((await errorsOf(() => new Child())).map(error => error.property)).toEqual([
      'nullable',
      'undefinable',
      'conditional',
      'nested',
      'allowed',
    ]);
  });

  it('hold when the subclass repeats them, and are replaced by the ones that it writes', async () => {
    class Repeated extends Draft {
      @IsOptional() @MaxLength(5) override title: unknown = undefined;
    }
    class Narrowed extends Draft {
      @IsNullable() @MaxLength(5) override title: unknown = undefined;
    }

    expect(await errorsOf(() => new Repeated())).toEqual([]);
    expect(failuresOf(await errorsOf(() => new Narrowed()))).toEqual(['title: isString', 'title: maxLength']);
    expect(await errorsOf(() => Object.assign(new Narrowed(), { title: null }))).toEqual([]);
  });

  it('come from the nearest class with a rule on the property, and never from a farther one', async () => {
    class Article extends Draft {
      @MinLength(2) override title: unknown = undefined;
    }
    class Review extends Article {
      @IsString() author: unknown = 'Ada';
    }
    class OptionalReview extends Review {
      @IsOptional() override title: unknown = undefined;
    }
    class LongReview extends OptionalReview {
      @MaxLength(5) override title: unknown = undefined;
    }

    // Review has no rule on the title: Article decides, and the condition of Draft does not come back.
    expect(failuresOf(await errorsOf(() => new Review()))).toEqual(['title: isString', 'title: minLength']);
    expect(await errorsOf(() => new OptionalReview())).toEqual([]);
    expect(failuresOf(await errorsOf(() => new LongReview()))).toEqual([
      'title: isString',
      'title: minLength',
      'title: maxLength',
    ]);
  });

  it('are left alone by a rule of the subclass that does not apply to the groups of the validation', async () => {
    class Article extends Draft {
      @MinLength(2, { groups: ['create'] }) override title: unknown = undefined;
    }

    expect(await errorsOf(() => new Article(), { groups: ['edit'], always: true })).toEqual([]);
    expect(failuresOf(await errorsOf(() => new Article(), { groups: ['create'], always: true }))).toEqual([
      'title: isString',
      'title: minLength',
    ]);
    expect(await errorsOf(() => new Article(), { strictGroups: true })).toEqual([]);
  });

  it('are left alone by a decorator that is no rule, such as @JSONSchema()', async () => {
    class Article extends Draft {
      @JSONSchema({ description: 'The title.' }) override title: unknown = undefined;
    }

    expect(await errorsOf(() => new Article())).toEqual([]);
  });

  it('are those of their own each: the ones of the items go with those of the property', async () => {
    class Base {
      @IsOptional({ each: true }) @IsInt({ each: true }) grades: unknown = [null];
    }
    class Same extends Base {}
    class Child extends Base {
      @IsArray() override grades: unknown = [null];
    }

    expect(await errorsOf(() => new Same())).toEqual([]);
    expect(failuresOf(await errorsOf(() => new Child()))).toEqual(['grades.0: isInt']);
  });

  it('win over @IsDefined() within one class, and lose to it from a subclass', async () => {
    class Same {
      @IsOptional() @IsDefined() title: unknown;
    }
    class Child extends Draft {
      @IsDefined() override title: unknown = undefined;
    }

    expect(await errorsOf(() => new Same())).toEqual([]);
    expect(failuresOf(await errorsOf(() => new Child()))).toEqual(['title: isDefined', 'title: isString']);
  });
});

describe('the conditions in what is made from the rules', () => {
  class Article extends Draft {
    @IsNotEmpty() override title: unknown = undefined;
  }

  it('are the same in the schemas', () => {
    expect(targetConstructorToSchema(Draft).required).toBeUndefined();
    expect(targetConstructorToSchema(Article)).toMatchObject({
      properties: { title: { type: 'string' } },
      required: ['title'],
    });
  });

  it('are the same in the mapped types', async () => {
    const required = ['title: isString', 'title: isNotEmpty'];

    for (const Dto of [PickType(Article, ['title']), OmitType(Article, []), IntersectionType(Article, class {})]) {
      expect(failuresOf(await errorsOf(() => new Dto()))).toEqual(required);
    }
    for (const Dto of [PickType(Draft, ['title']), OmitType(Draft, []), PartialType(Article)]) {
      expect(await errorsOf(() => new Dto())).toEqual([]);
    }
  });

  it('of PartialType() are those of a parent: a subclass that adds a rule repeats @IsOptional()', async () => {
    class User {
      @IsString() name: unknown;
    }
    class Update extends PartialType(User) {
      @MaxLength(5) override name: unknown = undefined;
    }
    class OptionalUpdate extends PartialType(User) {
      @IsOptional() @MaxLength(5) override name: unknown = undefined;
    }

    expect(failuresOf(await errorsOf(() => new Update()))).toEqual(['name: isString', 'name: maxLength']);
    expect(await errorsOf(() => new OptionalUpdate())).toEqual([]);
  });
});

describe('an inherited @AllowIf()', () => {
  class Account {
    @IsString() role: unknown = 'user';
    @AllowIf((account: Account) => account.role === 'admin')
    @IsArray()
    permissions?: unknown = undefined;
  }
  class StrictAccount extends Account {
    @ArrayMaxSize(1) override permissions: unknown = undefined;
  }
  class StricterAccount extends StrictAccount {
    @IsString({ each: true }) override permissions: unknown = undefined;
  }
  const whitelisted = { whitelist: true, forbidNonWhitelisted: true };
  const make = (Dto: new () => object, role: string) => (): object =>
    Object.assign(new Dto(), { role, permissions: ['a', 'b'] });

  it('holds whatever the subclasses add to the property', async () => {
    for (const Dto of [Account, StrictAccount, StricterAccount]) {
      expect(failuresOf(await errorsOf(make(Dto, 'user'), whitelisted))).toEqual(['permissions: whitelistValidation']);
    }
    expect(failuresOf(await errorsOf(make(StricterAccount, 'admin'), whitelisted))).toEqual([
      'permissions: arrayMaxSize',
    ]);
  });

  it('holds in the mapped types and in the classes that extend them', async () => {
    class Update extends PartialType(StrictAccount) {
      @IsString({ each: true }) override permissions: unknown = undefined;
    }

    for (const Dto of [Update, PickType(StrictAccount, ['role', 'permissions']), OmitType(StricterAccount, [])]) {
      expect(failuresOf(await errorsOf(make(Dto, 'user'), whitelisted))).toEqual(['permissions: whitelistValidation']);
    }
  });

  it('is replaced by another @AllowIf() on the property only', async () => {
    class OpenAccount extends StrictAccount {
      @AllowIf(() => true) override permissions: unknown = undefined;
    }

    expect(failuresOf(await errorsOf(make(OpenAccount, 'user'), whitelisted))).toEqual(['permissions: arrayMaxSize']);
  });
});
