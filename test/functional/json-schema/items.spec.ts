import {
  Allow,
  ArrayMaxSize,
  IsDefined,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateBy,
  ValidateIf,
  ValidateNested,
} from '../../../src';
import type { MemberDecorator, ValidationOptions } from '../../../src';
import { targetConstructorToSchema } from '../../../src/json-schema';
import type { JsonSchemaOptions } from '../../../src/json-schema';

describe('the schema of a property whose rules have each', () => {
  it('describes a list with each: true and a record with its own each, by the rules of their items joined', () => {
    class Line {
      @IsString() code: unknown;
    }
    class Order {
      @ArrayMaxSize(3) @IsString({ each: true }) @MaxLength(5, { each: true }) tags: unknown;
      @IsObject() @IsInt({ each: 'record' }) votes: unknown;
      @ValidateNested({ each: 'record' }) lines: unknown;
    }

    expect(targetConstructorToSchema(Order)).toEqual({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: {
        tags: { type: 'array', maxItems: 3, items: { type: 'string', maxLength: 5 } },
        votes: { type: 'object', additionalProperties: { type: 'integer' } },
        // The class of the lines is not known: each of them is an object, as the validation says.
        lines: { type: 'object', additionalProperties: { type: 'object' } },
      },
      required: ['tags', 'votes', 'lines'],
    });
    expect(targetConstructorToSchema(Line).required).toEqual(['code']);
  });

  it('describes the collection only, for items whose rules have no schema', () => {
    const isFree = (options: ValidationOptions): MemberDecorator =>
      ValidateBy({ name: 'isFree', validator: { validate: () => true } }, options);
    class Names {
      @isFree({ each: true }) list: unknown;
      @isFree({ each: 'record' }) record: unknown;
    }

    expect(targetConstructorToSchema(Names).properties).toEqual({
      list: { type: 'array' },
      record: { type: 'object' },
    });
  });

  it('asks for no collection when the rules with each check nothing', () => {
    class Loose {
      @IsOptional({ each: true }) @IsString() text: unknown;
      @Allow({ each: true } as object) anything: unknown;
    }

    const { properties, required } = targetConstructorToSchema(Loose);
    expect(properties).toEqual({ text: { type: 'string' }, anything: {} });
    expect(required).toEqual(['text']);
  });

  it('gives the rules of the items to their converters with each: true, also for a record', () => {
    const received: unknown[] = [];
    const additionalConverters: JsonSchemaOptions['additionalConverters'] = {
      isString: rule => {
        received.push([rule.propertyName, rule.each]);
        return { type: 'string' };
      },
    };
    class Names {
      @IsString() one: unknown;
      @IsString({ each: true }) list: unknown;
      @IsString({ each: 'record' }) record: unknown;
    }
    targetConstructorToSchema(Names, { additionalConverters });

    expect(received).toEqual([
      ['one', false],
      ['list', true],
      ['record', true],
    ]);
  });

  it('requires the property unless a condition of its own may skip the rules', () => {
    class Order {
      @ValidateNested() nested: unknown;
      @IsString({ each: true }) list: unknown;
      @IsDefined({ each: true }) defined: unknown;
      @IsOptional({ each: true }) @IsString({ each: true }) conditionalItems: unknown;
      @IsOptional() @ValidateNested() optional: unknown;
      @ValidateNested({ validateIf: () => false }) conditional: unknown;
      @IsString({ each: true, validateIf: () => false }) conditionalList: unknown;
      @ValidateIf(() => false) @IsString({ each: 'record' }) conditionalRecord: unknown;
    }

    expect(targetConstructorToSchema(Order).required).toEqual(['nested', 'list', 'defined', 'conditionalItems']);
    expect(targetConstructorToSchema(Order, { skipMissingProperties: true }).required).toBeUndefined();
  });
});
