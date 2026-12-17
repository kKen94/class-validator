import { IsString, validateSync } from '../../src';

describe('experimentalDecorators on members', () => {
  // Standard decorators refuse methods at compile time; experimentalDecorators accept them, so the decorator refuses
  // them when the class is defined.
  it('reject methods, which have no value to validate', () => {
    expect(() => {
      class Job {
        @IsString()
        run(): void {}
      }
      return Job;
    }).toThrow(
      new TypeError('@IsString() cannot decorate the method run: only public instance properties are validated.'),
    );
  });

  it('reject classes, which only a cast lets them decorate', () => {
    expect(() => {
      @(IsString() as any)
      class Job {}
      return Job;
    }).toThrow(new TypeError('@IsString() cannot decorate a class.'));
  });

  it('add a rule to an inherited property that a subclass declares again', () => {
    class Base {
      name: unknown = 1;
    }

    class Child extends Base {
      @IsString()
      declare name: unknown;
    }

    expect(validateSync(new Child()).map(error => error.constraints)).toEqual([{ isString: 'name must be a string' }]);
    expect(validateSync(new Base(), { forbidUnknownValues: false })).toEqual([]);
  });

  it('may be applied by hand to the prototype of a class', () => {
    class Post {
      title: unknown = 1;
    }
    IsString()(Post.prototype, 'title');

    expect(validateSync(new Post()).map(error => error.constraints)).toEqual([{ isString: 'title must be a string' }]);
  });
});
