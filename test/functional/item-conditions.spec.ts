import {
  IsInt,
  IsNullable,
  IsOptional,
  IsString,
  IsUndefinable,
  MinLength,
  ValidateIf,
  ValidateNested,
  ValidatePromise,
  validate,
  validateSync,
} from '../../src';
import type { ValidationArguments } from '../../src';
import { targetConstructorToSchema } from '../../src/json-schema';
import { errorsOf, failuresOf } from '../fixtures/failures';

describe('a condition with each', () => {
  it('lets the items through that it is about, and no other', async () => {
    class Grades {
      @IsOptional({ each: true }) @IsInt({ each: true }) optional: unknown = [2, null, undefined, 'x'];
      @IsNullable({ each: true }) @IsInt({ each: true }) nullable: unknown = [2, null, undefined, 'x'];
      @IsUndefinable({ each: true }) @IsInt({ each: true }) undefinable: unknown = [2, null, undefined, 'x'];
      @IsOptional({ each: 'record' }) @IsInt({ each: 'record' }) bySubject: unknown = { art: null, maths: 'x' };
      @ValidateIf((_grades, value) => value !== 'x', { each: true }) @IsInt({ each: true }) conditional: unknown = [
        2,
        null,
        'x',
      ];
    }

    expect(failuresOf(await errorsOf(() => new Grades()))).toEqual([
      'optional.3: isInt',
      'nullable.2: isInt',
      'nullable.3: isInt',
      'undefinable.1: isInt',
      'undefinable.3: isInt',
      'bySubject.maths: isInt',
      'conditional.1: isInt',
    ]);
  });

  it('receives the item as its value, and the place of the item in its arguments', () => {
    const seen: unknown[] = [];
    const record = (object: object, value: unknown, args: ValidationArguments): boolean => {
      seen.push([object, value, args.value, args.property, args.key]);
      return false;
    };
    class List {
      @ValidateIf(record, { each: true }) @IsInt({ each: true }) items: unknown = ['a', 'b'];
      @ValidateIf(record, { each: 'record' }) @IsInt({ each: 'record' }) byName: unknown = { first: 'c' };
    }
    const list = new List();

    expect(validateSync(list)).toEqual([]);
    expect(seen).toEqual([
      [list, 'a', 'a', 'items', 0],
      [list, 'b', 'b', 'items', 1],
      [list, 'c', 'c', 'byName', 'first'],
    ]);
  });

  it('says nothing about the property, which needs a condition of its own', async () => {
    class Grades {
      @IsOptional({ each: true }) @IsInt({ each: true }) required: unknown;
      @IsOptional() @IsOptional({ each: true }) @IsInt({ each: true }) optional: unknown;
    }

    expect(failuresOf(await errorsOf(() => new Grades()))).toEqual(['required: isArray']);
    expect(
      failuresOf(await errorsOf(() => Object.assign(new Grades(), { required: [null], optional: [null, 'x'] }))),
    ).toEqual(['optional.1: isInt']);
  });

  it('skips every rule of the item, nested ones included', async () => {
    class Line {
      @IsString() code: unknown = 1;
    }
    class Order {
      @IsOptional({ each: true }) @ValidateNested({ each: true }) lines: unknown = [new Line(), null, undefined, 'x'];
      @ValidateIf((_order, value) => value instanceof Line, { each: true })
      @IsString({ each: true })
      @ValidateNested({ each: true })
      others: unknown = ['x', new Line()];
    }

    expect(failuresOf(await errorsOf(() => new Order()))).toEqual([
      'lines.0.code: isString',
      'lines.3: nestedValidation',
      'others.1: isString',
      'others.1.code: isString',
    ]);
  });

  it('is about the items of its own each only', async () => {
    class Mixed {
      @IsOptional({ each: 'record' }) @IsInt({ each: true }) list: unknown = [null];
      @IsOptional({ each: true }) @IsInt({ each: 'record' }) record: unknown = { first: null };
      @IsOptional() @IsInt({ each: true }) property: unknown = [null];
    }

    expect(failuresOf(await errorsOf(() => new Mixed()))).toEqual([
      'list.0: isInt',
      'record.first: isInt',
      'property.0: isInt',
    ]);
  });

  it('does nothing without a rule that checks the items, and asks for no collection', async () => {
    class Loose {
      @IsOptional({ each: true }) @IsString() text: unknown = 'abc';
      @IsOptional({ each: true }) @MinLength(5) short: unknown = 'abc';
    }

    expect(failuresOf(await errorsOf(() => new Loose()))).toEqual(['short: minLength']);
  });

  it('looks at what the item resolves to with @ValidatePromise({ each: true })', async () => {
    class Pending {
      @ValidatePromise({ each: true })
      @IsOptional({ each: true })
      @IsInt({ each: true })
      grades: unknown = [Promise.resolve(null), Promise.resolve('x'), null, 3];
    }

    expect(failuresOf(await validate(new Pending()))).toEqual(['grades.1: isInt']);
  });
});

describe('the options that skip missing properties', () => {
  it('are never about the items of a collection', async () => {
    class Grades {
      @IsInt({ each: true }) list: unknown = [null, undefined];
      @IsInt({ each: 'record' }) record: unknown = { first: null };
      @IsInt({ each: true }) missing: unknown;
    }

    expect(failuresOf(await errorsOf(() => new Grades(), { skipMissingProperties: true }))).toEqual([
      'list.0: isInt',
      'list.1: isInt',
      'record.first: isInt',
    ]);
  });
});

describe('the schema of the items', () => {
  it('accepts null where a condition with each lets it through', () => {
    class Grades {
      @IsOptional({ each: true }) @IsInt({ each: true }) optional: unknown;
      @IsNullable({ each: true }) @IsInt({ each: true }) nullable: unknown;
      @IsUndefinable({ each: true }) @IsInt({ each: true }) undefinable: unknown;
      @IsOptional({ each: 'record' }) @IsInt({ each: 'record' }) bySubject: unknown;
    }

    expect(targetConstructorToSchema(Grades)).toMatchObject({
      properties: {
        optional: { type: 'array', items: { type: ['integer', 'null'] } },
        nullable: { type: 'array', items: { type: ['integer', 'null'] } },
        undefinable: { type: 'array', items: { type: 'integer' } },
        bySubject: { type: 'object', additionalProperties: { type: ['integer', 'null'] } },
      },
      required: ['optional', 'nullable', 'undefinable', 'bySubject'],
    });
  });

  it('is not made looser by the options that skip missing properties', () => {
    class Grades {
      @IsInt({ each: true }) list: unknown;
    }

    expect(targetConstructorToSchema(Grades, { skipMissingProperties: true })).toEqual(
      expect.objectContaining({ properties: { list: { type: ['array', 'null'], items: { type: 'integer' } } } }),
    );
  });
});
