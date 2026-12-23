import { Discriminator, Type, plainToInstance } from '@kken94/class-transformer';
import {
  Contains,
  IsDefined,
  IsNumber,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from '../../src/decorators/index';
import { ValidationTypes } from '../../src/constants/validation-types.constant';
import { validate, validateSync } from '../../src';
import type { ValidationError } from '../../src';

// The errors expose the validated objects only on request; these tests check which object each error points to.
const withTarget = { validationError: { target: true } };

describe('nested validation', () => {
  it('should report a missing nested object, next to @IsDefined() too', () => {
    expect.assertions(4);

    class MySubClass {
      @MinLength(5)
      name: string;
    }

    class MyClass {
      @Contains('hello')
      title: string;

      @ValidateNested()
      @IsDefined()
      mySubClass: MySubClass;
    }

    const model: MyClass = new MyClass();
    model.title = 'helo';

    return validate(model, withTarget).then(errors => {
      expect(errors[1]?.target).toEqual(model);
      expect(errors[1]?.value).toBeUndefined();
      expect(errors[1]?.property).toEqual('mySubClass');
      expect(errors[1]?.constraints).toEqual({
        isDefined: 'mySubClass should not be null or undefined',
        nestedValidation: 'mySubClass must be an object',
      });
    });
  });

  it('should validate nested objects', () => {
    expect.assertions(24);

    class MySubClass {
      @MinLength(5)
      name: string;
    }

    class MyClass {
      @Contains('hello')
      title: string;

      @ValidateNested()
      mySubClass: MySubClass;

      @ValidateNested({ each: true })
      mySubClasses: MySubClass[];
    }

    const model = new MyClass();
    model.title = 'helo world';
    model.mySubClass = new MySubClass();
    model.mySubClass.name = 'my';
    const subClass = (name: string): MySubClass => Object.assign(new MySubClass(), { name });
    model.mySubClasses = [subClass('my'), subClass('not-short')];

    return validate(model, withTarget).then(errors => {
      expect(errors.length).toEqual(3);

      expect(errors[0]?.target).toEqual(model);
      expect(errors[0]?.property).toEqual('title');
      expect(errors[0]?.constraints).toEqual({ contains: 'title must contain a hello string' });
      expect(errors[0]?.value).toEqual('helo world');

      expect(errors[1]?.target).toEqual(model);
      expect(errors[1]?.property).toEqual('mySubClass');
      expect(errors[1]?.value).toEqual(model.mySubClass);
      expect(errors[1]?.constraints).toBeUndefined();
      const subError1 = errors[1]?.children?.[0];
      expect(subError1?.target).toEqual(model.mySubClass);
      expect(subError1?.property).toEqual('name');
      expect(subError1?.constraints).toEqual({ minLength: 'name must be longer than or equal to 5 characters' });
      expect(subError1?.value).toEqual('my');

      expect(errors[2]?.target).toEqual(model);
      expect(errors[2]?.property).toEqual('mySubClasses');
      expect(errors[2]?.value).toEqual(model.mySubClasses);
      expect(errors[2]?.constraints).toBeUndefined();
      const subError2 = errors[2]?.children?.[0];
      expect(subError2?.target).toEqual(model.mySubClasses);
      expect(subError2?.value).toEqual(model.mySubClasses[0]);
      expect(subError2?.property).toEqual('0');
      const subSubError = subError2?.children?.[0];
      expect(subSubError?.target).toEqual(model.mySubClasses[0]);
      expect(subSubError?.property).toEqual('name');
      expect(subSubError?.constraints).toEqual({ minLength: 'name must be longer than or equal to 5 characters' });
      expect(subSubError?.value).toEqual('my');
    });
  });

  it('should validate when nested is not object', () => {
    expect.assertions(4);

    class MySubClass {
      @MinLength(5)
      name: string;
    }

    class MyClass {
      @ValidateNested()
      mySubClass: MySubClass;
    }

    const model = new MyClass();
    model.mySubClass = 'invalidnested object' as any;

    return validate(model, withTarget).then(errors => {
      expect(errors[0]?.target).toEqual(model);
      expect(errors[0]?.property).toEqual('mySubClass');
      expect(errors[0]?.children?.length).toEqual(0);
      expect(errors[0]?.constraints).toEqual({
        [ValidationTypes.NESTED_VALIDATION]: 'mySubClass must be an object',
      });
    });
  });

  it('should validate nested set', () => {
    expect.assertions(24);

    class MySubClass {
      @MinLength(5)
      name: string;
    }

    class MyClass {
      @Contains('hello')
      title: string;

      @ValidateNested()
      mySubClass: MySubClass;

      @ValidateNested({ each: true })
      mySubClasses: Set<MySubClass>;
    }

    const model = new MyClass();
    model.title = 'helo world';
    model.mySubClass = new MySubClass();
    model.mySubClass.name = 'my';
    model.mySubClasses = new Set();

    const submodel1 = new MySubClass();
    submodel1.name = 'my';
    model.mySubClasses.add(submodel1);

    const submodel2 = new MySubClass();
    submodel2.name = 'not-short';
    model.mySubClasses.add(submodel2);

    return validate(model, withTarget).then(errors => {
      expect(errors.length).toEqual(3);

      expect(errors[0]?.target).toEqual(model);
      expect(errors[0]?.property).toEqual('title');
      expect(errors[0]?.constraints).toEqual({ contains: 'title must contain a hello string' });
      expect(errors[0]?.value).toEqual('helo world');

      expect(errors[1]?.target).toEqual(model);
      expect(errors[1]?.property).toEqual('mySubClass');
      expect(errors[1]?.value).toEqual(model.mySubClass);
      expect(errors[1]?.constraints).toBeUndefined();
      const subError1 = errors[1]?.children?.[0];
      expect(subError1?.target).toEqual(model.mySubClass);
      expect(subError1?.property).toEqual('name');
      expect(subError1?.constraints).toEqual({ minLength: 'name must be longer than or equal to 5 characters' });
      expect(subError1?.value).toEqual('my');

      expect(errors[2]?.target).toEqual(model);
      expect(errors[2]?.property).toEqual('mySubClasses');
      expect(errors[2]?.value).toEqual(model.mySubClasses);
      expect(errors[2]?.constraints).toBeUndefined();
      const subError2 = errors[2]?.children?.[0];
      expect(subError2?.target).toEqual(model.mySubClasses);
      expect(subError2?.value).toEqual(submodel1);
      expect(subError2?.property).toEqual('0');
      const subSubError = subError2?.children?.[0];
      expect(subSubError?.target).toEqual(submodel1);
      expect(subSubError?.property).toEqual('name');
      expect(subSubError?.constraints).toEqual({ minLength: 'name must be longer than or equal to 5 characters' });
      expect(subSubError?.value).toEqual('my');
    });
  });

  it('should validate nested map', () => {
    expect.assertions(24);

    class MySubClass {
      @MinLength(5)
      name: string;
    }

    class MyClass {
      @Contains('hello')
      title: string;

      @ValidateNested()
      mySubClass: MySubClass;

      @ValidateNested({ each: true })
      mySubClasses: Map<string, MySubClass>;
    }

    const model = new MyClass();
    model.title = 'helo world';
    model.mySubClass = new MySubClass();
    model.mySubClass.name = 'my';
    model.mySubClasses = new Map();

    const submodel1 = new MySubClass();
    submodel1.name = 'my';
    model.mySubClasses.set('key1', submodel1);

    const submodel2 = new MySubClass();
    submodel2.name = 'not-short';
    model.mySubClasses.set('key2', submodel2);

    return validate(model, withTarget).then(errors => {
      expect(errors.length).toEqual(3);

      expect(errors[0]?.target).toEqual(model);
      expect(errors[0]?.property).toEqual('title');
      expect(errors[0]?.constraints).toEqual({ contains: 'title must contain a hello string' });
      expect(errors[0]?.value).toEqual('helo world');

      expect(errors[1]?.target).toEqual(model);
      expect(errors[1]?.property).toEqual('mySubClass');
      expect(errors[1]?.value).toEqual(model.mySubClass);
      expect(errors[1]?.constraints).toBeUndefined();
      const subError1 = errors[1]?.children?.[0];
      expect(subError1?.target).toEqual(model.mySubClass);
      expect(subError1?.property).toEqual('name');
      expect(subError1?.constraints).toEqual({ minLength: 'name must be longer than or equal to 5 characters' });
      expect(subError1?.value).toEqual('my');

      expect(errors[2]?.target).toEqual(model);
      expect(errors[2]?.property).toEqual('mySubClasses');
      expect(errors[2]?.value).toEqual(model.mySubClasses);
      expect(errors[2]?.constraints).toBeUndefined();
      const subError2 = errors[2]?.children?.[0];
      expect(subError2?.target).toEqual(model.mySubClasses);
      expect(subError2?.value).toEqual(submodel1);
      expect(subError2?.property).toEqual('key1');
      const subSubError = subError2?.children?.[0];
      expect(subSubError?.target).toEqual(submodel1);
      expect(subSubError?.property).toEqual('name');
      expect(subSubError?.constraints).toEqual({ minLength: 'name must be longer than or equal to 5 characters' });
      expect(subSubError?.value).toEqual('my');
    });
  });

  it('nestedValidation should be defined as an error for the property specifying the decorator when validation fails.', () => {
    class MySubClass {
      @MinLength(5)
      name: string;
    }

    class MyClass {
      @ValidateNested()
      nestedWithClassValue: MySubClass;

      @ValidateNested()
      nestedWithPrimitiveValue: MySubClass;
    }

    const model = new MyClass();
    model.nestedWithClassValue = new MySubClass();
    model.nestedWithPrimitiveValue = 'invalid' as any;

    return validate(model, { stopAtFirstError: true }).then(errors => {
      expect(errors[0]?.property).toEqual('nestedWithClassValue');
      expect(errors[0]?.children?.length).toEqual(1);
      expect(errors[0]?.children?.[0]?.constraints).toHaveProperty('minLength');
      expect(errors[1]?.property).toEqual('nestedWithPrimitiveValue');
      expect(errors[1]?.constraints).toHaveProperty('nestedValidation');
    });
  });
});

/**
 * The failed constraints of a list of errors, each as the path of its property and its key. The error of an unknown
 * value, whose property is empty, is about its parent's path.
 */
function failures(errors: ValidationError[], parentPath: string[] = []): string[] {
  return errors.flatMap(error => {
    const path = error.property === '' ? parentPath : [...parentPath, error.property];
    return [
      ...Object.keys(error.constraints ?? {}).map(key => `${path.join('.')}:${key}`),
      ...failures(error.children ?? [], path),
    ];
  });
}

describe('nested graphs', () => {
  it('validates a cyclic graph once along each path, without overflowing the stack', () => {
    class TreeNode {
      @MinLength(2)
      name: string;

      @IsOptional()
      @ValidateNested()
      parent?: TreeNode;

      @ValidateNested({ each: true })
      children: TreeNode[] = [];

      constructor(name: string, parent?: TreeNode) {
        this.name = name;
        this.parent = parent;
        parent?.children.push(this);
      }
    }

    const root = new TreeNode('r');
    new TreeNode('l', root);

    expect(failures(validateSync(root))).toEqual(['name:minLength', 'children.0.name:minLength']);
  });

  it('validates once a collection that one of its items holds', () => {
    class Member {
      @MinLength(3)
      name = 'x';

      @ValidateNested({ each: true })
      team: unknown[] = [];
    }

    const member = new Member();
    member.team.push(member, new Member());

    expect(failures(validateSync(member))).toEqual(['name:minLength', 'team.1.name:minLength']);

    const guest = new Member();
    guest.team = member.team;
    expect(failures(validateSync(guest))).toEqual(['name:minLength', 'team.0.name:minLength', 'team.1.name:minLength']);
  });

  it('refuses an array that holds itself, as any array inside an array', () => {
    class Bag {
      @ValidateNested({ each: true })
      items: unknown[] = [];
    }

    const bag = new Bag();
    bag.items.push(bag.items);

    expect(failures(validateSync(bag))).toEqual(['items.0:nestedValidation']);
  });

  it('validates an object shared by two properties at both places', () => {
    class Address {
      @MinLength(3)
      city = 'X';
    }

    class Order {
      @ValidateNested()
      billing: Address;

      @ValidateNested()
      shipping: Address;
    }

    const order = new Order();
    order.billing = order.shipping = new Address();

    expect(failures(validateSync(order))).toEqual(['billing.city:minLength', 'shipping.city:minLength']);
  });

  it('names the items of a Map by their keys, null included', () => {
    class Child {
      @MinLength(3)
      name = 'x';
    }

    class Parent {
      @ValidateNested({ each: true })
      children = new Map<unknown, Child>([
        [null, new Child()],
        [1, new Child()],
      ]);
    }

    expect(failures(validateSync(new Parent()))).toEqual(['children.null.name:minLength', 'children.1.name:minLength']);
  });

  it('gives the object that holds a value that is not an object to the message', () => {
    let object: unknown;

    class Order {
      @ValidateNested({ message: '$target.$property must be an object' })
      customer: unknown = 'not-an-object';

      @ValidateNested({
        message: args => {
          object = args.object;
          return 'invalid';
        },
      })
      seller: unknown = 42;
    }

    const order = new Order();
    const errors = validateSync(order);

    expect(errors[0]?.constraints).toEqual({ nestedValidation: 'Order.customer must be an object' });
    expect(object).toBe(order);
  });

  it('gives the object that holds a collection to the messages of its items', () => {
    let object: unknown;

    class Order {
      @ValidateNested({ each: true, message: '$target.$property must hold objects' })
      items: unknown[] = ['not-an-object'];

      @ValidateNested({
        each: true,
        message: args => {
          object = args.object;
          return 'invalid';
        },
      })
      lines = new Set([42]);
    }

    const order = new Order();
    const [items] = validateSync(order, withTarget);

    expect(items?.children?.map(error => error.constraints)).toEqual([
      { nestedValidation: 'Order.items[0] must hold objects' },
    ]);
    // The error of an item still points to the collection that holds it.
    expect(items?.children?.[0]?.target).toBe(order.items);
    expect(object).toBe(order);
  });

  it('refuses the missing items of a nested collection, which the options for missing properties do not skip', () => {
    class Line {
      @MinLength(2)
      name = 'ok';
    }

    class Order {
      @ValidateNested({ each: true })
      lines: unknown[] = [new Line(), null, undefined];
    }

    for (const options of [{}, { skipNullProperties: true }, { skipMissingProperties: true }]) {
      const [lines] = validateSync(new Order(), options);
      expect(lines?.children?.map(error => [error.property, error.constraints])).toEqual([
        ['1', { nestedValidation: 'lines[1] must be an object' }],
        ['2', { nestedValidation: 'lines[2] must be an object' }],
      ]);
    }
  });

  it('applies @ValidateNested only when its validateIf option returns true', () => {
    class Child {
      @MinLength(3)
      name = 'x';
    }

    class Parent {
      enabled = false;

      @ValidateNested({ validateIf: (parent: Parent) => parent.enabled })
      child = new Child();

      @ValidateNested({ validateIf: (parent: Parent) => parent.enabled })
      notAnObject: unknown = 'x';

      @ValidateNested({ each: true, validateIf: (parent: Parent) => parent.enabled })
      children = [new Child()];
    }

    expect(validateSync(new Parent())).toEqual([]);
    // The condition gets the object that holds the property, also for the items of a collection.
    expect(failures(validateSync(Object.assign(new Parent(), { enabled: true })))).toEqual([
      'child.name:minLength',
      'notAnObject:nestedValidation',
      'children.0.name:minLength',
    ]);
  });

  it('validates a nested object without a prototype as an object, which has no rules', () => {
    class Request {
      @ValidateNested()
      meta: object = Object.assign(Object.create(null), { a: '1' });
    }

    expect(validateSync(new Request(), { forbidUnknownValues: false })).toEqual([]);
    expect(failures(validateSync(new Request()))).toEqual(['meta:unknownValue']);
  });
});

describe('a discriminator of class-transformer with a rule', () => {
  function drawingWith(options: { keepDiscriminatorProperty?: boolean }) {
    @Discriminator({
      ...options,
      property: 'kind',
      subTypes: () => [
        { name: 'circle', value: Circle },
        { name: 'square', value: Square },
      ],
    })
    abstract class Shape {
      @IsString() kind: string;
    }
    class Circle extends Shape {
      @IsNumber() radius: number;
    }
    class Square extends Shape {
      @IsNumber() side: number;
    }
    class Drawing {
      @ValidateNested() @Type(() => Shape) shape: Shape;
    }
    return Drawing;
  }
  const body = { shape: { kind: 'circle', radius: 1 } };

  it('fails for every body, since the instance does not have the property', () => {
    const errors = validateSync(plainToInstance(drawingWith({}), body));

    expect(errors[0]?.children?.map(({ constraints }) => constraints)).toEqual([{ isString: 'kind must be a string' }]);
  });

  it('passes with keepDiscriminatorProperty', () => {
    expect(validateSync(plainToInstance(drawingWith({ keepDiscriminatorProperty: true }), body))).toEqual([]);
  });
});
