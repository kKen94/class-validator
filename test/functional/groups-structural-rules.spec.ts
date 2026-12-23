import {
  Allow,
  AllowIf,
  IsNullable,
  IsOptional,
  IsString,
  IsUndefinable,
  ValidateIf,
  ValidateNested,
  ValidatePromise,
  getMetadataStorage,
  validate,
  validateSync,
} from '../../src';

// The rules without groups that shape the validation of a property, rather than check its value, apply whatever the
// groups of the validation: otherwise the rules of a group would check values that the property declares optional,
// and nested values would be left unvalidated, or deleted by the whitelist.
describe('the rules that shape the validation, with groups', () => {
  it('skip the rules of a group on a missing value with @IsOptional()', () => {
    class Post {
      @IsOptional()
      @IsString({ groups: ['create'] })
      title: unknown;
    }

    expect(validateSync(new Post(), { groups: ['create'] })).toEqual([]);
    expect(validateSync(Object.assign(new Post(), { title: 1 }), { groups: ['create'] })).toHaveLength(1);
  });

  it('skip the rules of a group with @IsNullable(), @IsUndefinable() and @ValidateIf()', () => {
    class Post {
      @IsNullable()
      @IsString({ groups: ['create'] })
      subtitle: unknown = null;

      @IsUndefinable()
      @IsString({ groups: ['create'] })
      summary: unknown = undefined;

      @ValidateIf(() => false)
      @IsString({ groups: ['create'] })
      body: unknown = 1;
    }

    expect(validateSync(new Post(), { groups: ['create'] })).toEqual([]);
  });

  it('let the whitelist remove a property that @AllowIf() does not allow, and keep one that it allows', () => {
    class Post {
      @AllowIf(() => true)
      @IsString({ groups: ['update'] })
      title: unknown = 1;

      @AllowIf(() => false)
      @IsString({ groups: ['create'] })
      secret: unknown = 1;
    }

    const post = new Post();
    expect(validateSync(post, { groups: ['create'], whitelist: true })).toEqual([]);
    expect(Object.keys(post)).toEqual(['title']);
  });

  it('validate the values nested in a property with @ValidateNested()', () => {
    class Author {
      @IsString({ groups: ['create'] })
      name: unknown = 1;
    }
    class Post {
      @ValidateNested()
      author = new Author();
    }

    const [error] = validateSync(new Post(), { groups: ['create'] });

    expect(error?.property).toBe('author');
    expect(error?.children?.map(child => child.property)).toEqual(['name']);
  });

  it('validate the value of a promise with @ValidatePromise()', async () => {
    class Post {
      @ValidatePromise()
      @IsString({ groups: ['create'] })
      title: unknown = Promise.resolve(1);
    }

    const errors = await validate(new Post(), { groups: ['create'] });

    expect(errors.map(error => Object.keys(error.constraints ?? {}))).toEqual([['isString']]);
  });

  it('keep their property under the whitelist, which removes only the properties without rules', () => {
    class Author {
      @IsString({ groups: ['create'] })
      name = 'Ada';
    }
    class Post {
      @Allow()
      tags: unknown = ['a'];

      @ValidateNested()
      author = new Author();

      unknown = 'x';
    }

    const post = new Post();
    expect(validateSync(post, { groups: ['create'], whitelist: true })).toEqual([]);
    expect(Object.keys(post)).toEqual(['tags', 'author']);
    expect(post.author.name).toBe('Ada');
  });

  it('apply only to their groups when they have groups of their own', () => {
    class Post {
      @IsOptional({ groups: ['update'] })
      @IsString({ groups: ['create', 'update'] })
      title: unknown;
    }

    expect(validateSync(new Post(), { groups: ['update'] })).toEqual([]);
    expect(validateSync(new Post(), { groups: ['create'] })).toHaveLength(1);
  });

  it('apply only to their groups, or with always to every group, for @IsNullable() and @IsUndefinable()', () => {
    class Post {
      @IsNullable({ groups: ['update'] })
      @IsString({ groups: ['create', 'update'] })
      title: unknown = null;

      @IsUndefinable({ groups: ['update'] })
      @IsString({ groups: ['create', 'update'] })
      summary: unknown;

      @IsNullable({ groups: ['update'], always: true })
      @IsUndefinable({ groups: ['update'], always: true })
      @IsString({ groups: ['create', 'update'] })
      note: unknown = null;
    }
    const failing = (groups: string[]): string[] => validateSync(new Post(), { groups }).map(error => error.property);

    expect(failing(['update'])).toEqual([]);
    expect(failing(['create'])).toEqual(['title', 'summary']);
  });

  it('apply with strictGroups and no groups, as the rules of the metadata storage say', () => {
    class Post {
      @IsOptional()
      @IsString({ groups: ['create'] })
      title: unknown;
    }

    expect(validateSync(new Post(), { strictGroups: true })).toEqual([]);
    expect(
      getMetadataStorage()
        .getTargetValidationMetadatas(Post, false, true, ['update'])
        .map(metadata => metadata.name),
    ).toEqual(['isOptional']);
  });
});
