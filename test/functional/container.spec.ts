import { IsString, Validate, ValidatorConstraint, useContainer, validateSync } from '../../src';
import type { IocContainer, ValidationArguments, ValidatorConstraintInterface } from '../../src';

class NameRepository {
  constructor(readonly taken: string[]) {}
}

@ValidatorConstraint({ name: 'isFreeName' })
class IsFreeName implements ValidatorConstraintInterface {
  readonly repository: NameRepository;

  // The library creates the constraint without arguments when no container gives it.
  constructor(repository = new NameRepository(['root'])) {
    this.repository = repository;
  }

  validate(value: unknown): boolean {
    return typeof value === 'string' && !this.repository.taken.includes(value);
  }

  defaultMessage(args: ValidationArguments): string {
    return `${String(args.value)} is taken`;
  }
}

class User {
  @IsString()
  @Validate(IsFreeName)
  name: string;

  constructor(name: string) {
    this.name = name;
  }
}

function errorsOf(name: string): unknown[] {
  return validateSync(new User(name)).map(error => error.constraints);
}

// A container that knows IsFreeName only, with a repository where 'admin' is taken.
function adminContainer(): IocContainer {
  const constraint = new IsFreeName(new NameRepository(['admin']));
  return { get: (cls): any => (cls === IsFreeName ? constraint : undefined) };
}

// Shaped like TypeDI's Container: it throws for the classes it was not given.
class TypeDiLikeContainer {
  static readonly services = new Map<unknown, unknown>();

  static get<T>(type: new (...args: any[]) => T): T {
    if (!this.services.has(type)) throw new Error(`Service with "${type.name}" identifier was not found`);
    return this.services.get(type) as T;
  }
}

// Shaped like the application context of NestJS: it throws for the classes that are not its providers.
class NestLikeApplicationContext {
  constructor(private readonly providers: Map<unknown, unknown>) {}

  get<TInput = any, TResult = TInput>(typeOrToken: (new (...args: never[]) => TInput) | string | symbol): TResult {
    if (!this.providers.has(typeOrToken)) {
      const name = typeof typeOrToken === 'function' ? typeOrToken.name : String(typeOrToken);
      throw new Error(`Nest could not find ${name} element`);
    }
    return this.providers.get(typeOrToken) as TResult;
  }
}

describe('useContainer', () => {
  afterEach(() => {
    useContainer(undefined);
    TypeDiLikeContainer.services.clear();
  });

  it('creates the constraint classes itself when no container is set', () => {
    expect(errorsOf('root')).toEqual([{ isFreeName: 'root is taken' }]);
    expect(errorsOf('admin')).toEqual([]);
  });

  it('takes the constraint classes from the container, which injects their services', () => {
    TypeDiLikeContainer.services.set(IsFreeName, new IsFreeName(new NameRepository(['admin'])));
    useContainer(TypeDiLikeContainer);

    expect(errorsOf('admin')).toEqual([{ isFreeName: 'admin is taken' }]);
    expect(errorsOf('root')).toEqual([]);
  });

  it('asks the container for the constraint classes of the user only, not for the classes of the library', () => {
    const asked: unknown[] = [];
    useContainer({
      get(cls) {
        asked.push(cls);
        return undefined;
      },
    });

    validateSync(new User('admin'));

    expect(asked).toEqual([IsFreeName]);
  });

  it('creates the instance itself when the container returns undefined or null', () => {
    useContainer({ get: () => undefined });
    expect(errorsOf('root')).toEqual([{ isFreeName: 'root is taken' }]);

    // A container written without types can return null: the test does it on purpose, which the type of get does not
    // allow.
    useContainer({ get: () => null as any });
    expect(errorsOf('root')).toEqual([{ isFreeName: 'root is taken' }]);
  });

  it('fails the validation with the error of the container, unless fallbackOnErrors is set', () => {
    useContainer(new NestLikeApplicationContext(new Map()));
    expect(() => validateSync(new User('root'))).toThrow(new Error('Nest could not find IsFreeName element'));

    useContainer(new NestLikeApplicationContext(new Map()), { fallbackOnErrors: true });
    expect(errorsOf('root')).toEqual([{ isFreeName: 'root is taken' }]);
  });

  it('goes back to the instances of the library after useContainer(undefined)', () => {
    useContainer(adminContainer());
    expect(errorsOf('admin')).toEqual([{ isFreeName: 'admin is taken' }]);

    useContainer(undefined);
    expect(errorsOf('admin')).toEqual([]);
  });

  it('creates one instance of a constraint class and keeps it', () => {
    let created = 0;

    @ValidatorConstraint({ name: 'isCounted' })
    class IsCounted implements ValidatorConstraintInterface {
      constructor() {
        created++;
      }

      validate(): boolean {
        return true;
      }
    }

    class Counted {
      @Validate(IsCounted)
      value = 1;
    }

    validateSync(new Counted());
    validateSync(new Counted());

    expect(created).toBe(1);
  });

  it('shares the container with every other copy of this major version, such as its other build', async () => {
    await jest.isolateModulesAsync(async () => {
      const otherCopy = await import('../../src/index');
      otherCopy.useContainer(adminContainer());
    });

    expect(errorsOf('admin')).toEqual([{ isFreeName: 'admin is taken' }]);
  });
});
