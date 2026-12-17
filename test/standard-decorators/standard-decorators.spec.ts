import {
  getMetadataStorage,
  IsInt,
  IsNotEmpty,
  IsString,
  MinLength,
  registerDecorator,
  validateSync,
} from '../../src/index';

describe('standard decorators', () => {
  it('validate fields, accessor fields, getters and setters, the rules of fields last', () => {
    class User {
      @IsString()
      name: unknown = 1;

      @MinLength(3)
      accessor nickname = 'ab';

      @IsInt()
      get age(): unknown {
        return 'x';
      }

      // Without a getter the property reads as undefined.
      @IsNotEmpty()
      set code(value: string) {
        void value;
      }
    }

    expect(validateSync(new User()).map(error => [error.property, Object.keys(error.constraints ?? {})])).toEqual([
      ['nickname', ['minLength']],
      ['age', ['isInt']],
      ['code', ['isNotEmpty']],
      ['name', ['isString']],
    ]);
  });

  it('keep their rules on the class, under the key of this library', () => {
    class Post {
      @IsString()
      title = 'x';
    }

    const symbolMetadata = (Symbol as unknown as { metadata: symbol }).metadata;
    expect(symbolMetadata).toBe(Symbol.for('Symbol.metadata'));
    const metadata = (Post as unknown as Record<symbol, object>)[symbolMetadata];
    expect(Object.getOwnPropertySymbols(metadata)).toEqual([
      Symbol.for('@kken94/class-validator.decorator-entries.v1'),
    ]);
  });

  it('leave the rules of a parent to the parent when the subclass has decorators of other libraries only', () => {
    const tag = (value: undefined, context: ClassFieldDecoratorContext): void => {
      void value;
      void context;
    };

    class Base {
      @IsString()
      name: unknown = 1;
    }

    class Child extends Base {
      @tag
      nickname = '';
    }

    expect(
      getMetadataStorage()
        .getTargetValidationMetadatas(Child, false, false)
        .map(rule => rule.target),
    ).toEqual([Base]);
    expect(validateSync(new Child()).map(error => error.constraints)).toEqual([{ isString: 'name must be a string' }]);
  });

  it('give their rules to the storage once the class is defined', () => {
    const rulesDuringDefinition: number[] = [];
    const inspect = (value: abstract new () => unknown, context: ClassDecoratorContext): void => {
      void context;
      rulesDuringDefinition.push(getMetadataStorage().getTargetValidationMetadatas(value, false, false).length);
    };

    @inspect
    class User {
      @IsString()
      name = 'Umed';
    }

    expect(rulesDuringDefinition).toEqual([0]);
    expect(getMetadataStorage().getTargetValidationMetadatas(User, false, false)).toHaveLength(1);
  });

  it('show their rules to the static blocks and the class initializers, which run after the class decorators', () => {
    const count = (cls: abstract new () => unknown): number =>
      getMetadataStorage().getTargetValidationMetadatas(cls, false, false).length;
    const seen: Record<string, number> = {};
    const inspect = (value: abstract new () => unknown, context: ClassDecoratorContext): void => {
      seen.classDecorator = count(value);
      context.addInitializer(function () {
        seen.classInitializer = count(this);
      });
    };

    @inspect
    class User {
      @IsString()
      name = 'Umed';

      static {
        seen.staticBlock = count(this);
      }
    }

    expect(seen).toEqual({ classDecorator: 0, staticBlock: 1, classInitializer: 1 });
    expect(count(User)).toBe(1);
  });

  it('apply to the class that a class decorator returns in place of the decorated one', () => {
    function Timestamped<T extends new (...args: any[]) => object>(value: T, context: ClassDecoratorContext<T>): T {
      void context;
      return class extends value {
        createdAt = new Date();
      };
    }

    @Timestamped
    class Post {
      @IsString()
      title: unknown = 1;
    }

    expect(validateSync(new Post()).map(error => error.constraints)).toEqual([{ isString: 'title must be a string' }]);
  });

  it('combine their rules with those that registerDecorator adds to the class', () => {
    class Post {
      @IsString()
      title: unknown = 1;
    }
    registerDecorator({ target: Post, propertyName: 'title', name: 'isShort', validator: { validate: () => false } });

    expect(validateSync(new Post()).map(error => error.constraints)).toEqual([
      { isShort: '', isString: 'title must be a string' },
    ]);
  });

  // The validation reads and reports the public instance properties of an object: a rule on any other member would
  // never run, so the decorator refuses it when the class is defined.
  describe('reject', () => {
    it('private members', () => {
      expect(() => {
        class User {
          @IsString()
          #secret = 's';

          read(): string {
            return this.#secret;
          }
        }
        return User;
      }).toThrow(
        new TypeError(
          '@IsString() cannot decorate the private member #secret: only public instance properties are ' + 'validated.',
        ),
      );
    });

    it('methods and classes, which only a cast lets them decorate', () => {
      expect(() => {
        class Job {
          @(IsString() as any)
          run(): void {}
        }
        return Job;
      }).toThrow(
        new TypeError('@IsString() cannot decorate the method run: only public instance properties are validated.'),
      );

      expect(() => {
        @(IsString() as any)
        class Job {}
        return Job;
      }).toThrow(new TypeError('@IsString() cannot decorate a class.'));
    });

    it('a compiler without decorator metadata', () => {
      const context = { kind: 'field', name: 'name', static: false, private: false, metadata: undefined };

      expect(() => IsString()(undefined, context as unknown as ClassFieldDecoratorContext)).toThrow(
        new TypeError(
          '@IsString() needs decorator metadata, which the class did not get: compile it with TypeScript 5.2 ' +
            'or later, or with experimentalDecorators, and load @kken94/class-validator before it is defined.',
        ),
      );
    });
  });
});
