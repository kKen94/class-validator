// With emitDecoratorMetadata, TypeScript records the declared type of each decorated property, which
// Reflect.getMetadata reads once a polyfill such as reflect-metadata is loaded. Standard decorators record none.
import 'reflect-metadata';
import { Type, defaultMetadataStorage } from '@kken94/class-transformer';
import {
  IsDefined,
  IsOptional,
  IsString,
  MinLength,
  Validate,
  ValidateNested,
  ValidatePromise,
  ValidatorConstraint,
  registerDecorator,
} from '../../../src';
import type { ValidationArguments, ValidatorConstraintInterface } from '../../../src';
import { targetConstructorToSchema, validationMetadatasToSchemas } from '../../../src/json-schema';

@ValidatorConstraint()
class CustomTextLength implements ValidatorConstraintInterface {
  validate(text: string, args: ValidationArguments): boolean {
    const [min, max] = args.constraints as [number, number];
    return text.length > min && text.length < max;
  }
}

class User {
  @IsDefined()
  id: string;
}

class Post {
  @Validate(CustomTextLength, [0, 11])
  title: string;

  @IsOptional()
  @ValidateNested()
  user: User;
}

class InvalidPost {
  @Validate(CustomTextLength, [0, 11])
  titleNumber: number;

  @Validate(CustomTextLength, [0, 11])
  titleBoolean: boolean;
}

describe('the declared types of experimentalDecorators', () => {
  it('give the schema of a rule without a converter', () => {
    registerDecorator({ name: 'nonExistent', target: User, propertyName: 'id', validator: { validate: () => true } });

    expect(targetConstructorToSchema(User).properties?.id).toEqual({ not: { type: 'null' }, type: 'string' });
  });

  it('give the schema of a constraint class without a converter', () => {
    const schemas = validationMetadatasToSchemas({ classes: [Post, InvalidPost] });

    expect(schemas.Post?.properties?.title).toEqual({ type: 'string' });
    expect(schemas.InvalidPost).toEqual({
      type: 'object',
      properties: { titleNumber: { type: 'number' }, titleBoolean: { type: 'boolean' } },
      required: ['titleNumber', 'titleBoolean'],
    });
  });

  it('describe nothing for a declared type of Object, which TypeScript also writes for unions and unknown', () => {
    @ValidatorConstraint({ name: 'isStringOrNumber' })
    class IsStringOrNumber implements ValidatorConstraintInterface {
      validate(value: unknown): boolean {
        return typeof value === 'string' || typeof value === 'number';
      }
    }

    class Setting {
      @Validate(IsStringOrNumber)
      value: string | number;

      @Validate(IsStringOrNumber)
      fallback: unknown;
    }

    expect(Reflect.getMetadata('design:type', Setting.prototype, 'value')).toBe(Object);
    expect(targetConstructorToSchema(Setting).properties).toEqual({ value: {}, fallback: {} });
  });

  it('give the class of a nested value without @Type', () => {
    const schemas = validationMetadatasToSchemas({ classes: [Post] });

    expect(schemas.Post?.properties?.user).toEqual({ anyOf: [{ $ref: '#/$defs/User' }, { type: 'null' }] });
    expect(Object.keys(schemas)).toEqual(['Post', 'User']);
  });

  it('give the collection of nested values, each of which is any object without @Type', () => {
    class Item {
      @IsString() id: string;
    }
    class List {
      @ValidateNested({ each: true }) items: Item[];
      @ValidateNested({ each: true }) byKey: Map<string, Item>;
      @ValidateNested({ each: true }) unique: Set<Item>;
    }

    expect(targetConstructorToSchema(List).properties).toEqual({
      items: { type: 'array', items: { type: 'object' } },
      byKey: { type: 'object', additionalProperties: { type: 'object' } },
      unique: { type: 'array', uniqueItems: true, items: { type: 'object' } },
    });

    class TypedList {
      @ValidateNested({ each: true }) @Type(() => Item) items: Item[];
      @ValidateNested({ each: true }) @Type(() => Item) byKey: Map<string, Item>;
      @ValidateNested({ each: true }) @Type(() => Item) unique: Set<Item>;
    }
    const options = { classTransformerMetadataStorage: defaultMetadataStorage };
    expect(targetConstructorToSchema(TypedList, options).properties).toEqual({
      items: { type: 'array', items: { $ref: '#/$defs/Item' } },
      byKey: { type: 'object', additionalProperties: { $ref: '#/$defs/Item' } },
      unique: { type: 'array', uniqueItems: true, items: { $ref: '#/$defs/Item' } },
    });
  });

  it('say nothing of a nested value whose type function reads the value', () => {
    class Shape {
      @IsString() name: string;
    }
    class Drawing {
      @ValidateNested() @Type(({ object }) => (object.isRound === true ? User : Shape)) main: Shape;
      @ValidateNested() other: Shape;
    }
    const options = { classTransformerMetadataStorage: defaultMetadataStorage };

    expect(Reflect.getMetadata('design:type', Drawing.prototype, 'main')).toBe(Shape);
    expect(targetConstructorToSchema(Drawing, options).properties).toEqual({
      main: { type: 'object' },
      other: { $ref: '#/$defs/Shape' },
    });
  });

  it('give the collection of a rule with each', () => {
    class Article {
      @MinLength(2, { each: true }) userStatus: Map<string, string>;
      @MinLength(2, { each: true }) tags: Set<string>;
      @MinLength(2, { each: true }) names: string[];
      // A rule with each refuses a single value, whatever its declared type.
      @MinLength(2, { each: true }) title: string;
    }

    expect(targetConstructorToSchema(Article).properties).toEqual({
      userStatus: { type: 'object', additionalProperties: { type: 'string', minLength: 2 } },
      tags: { type: 'array', uniqueItems: true, items: { type: 'string', minLength: 2 } },
      names: { type: 'array', items: { type: 'string', minLength: 2 } },
      title: { type: 'array', items: { type: 'string', minLength: 2 } },
    });
  });

  it('describe built-in classes by their JSON shape', () => {
    @ValidatorConstraint({ name: 'anything' })
    class Anything implements ValidatorConstraintInterface {
      validate(): boolean {
        return true;
      }
    }
    class Holder {
      @Validate(Anything) tags: string[];
      @Validate(Anything) createdAt: Date;
      @ValidatePromise() @ValidateNested() later: Promise<User>;
    }

    expect(targetConstructorToSchema(Holder).properties).toEqual({
      tags: { type: 'array' },
      createdAt: { type: 'string', format: 'date-time' },
      later: { type: 'object' },
    });
  });
});
