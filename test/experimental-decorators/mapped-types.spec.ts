// With emitDecoratorMetadata, TypeScript records the declared type of each decorated property, which reflect-metadata
// reads: the classes of the mapped types get the declared types of the properties they take.
import 'reflect-metadata';
import { IsInt, IsOptional, IsString, ValidateNested, getMetadataStorage, validateSync } from '../../src';
import { targetConstructorToSchema } from '../../src/json-schema';
import { IntersectionType, OmitType, PartialType, PickType } from '../../src/mapped-types';

class Address {
  @IsString() city: string;
}

class Query {
  @IsInt() page: number;
  @IsOptional() @IsString() search?: string;
  @ValidateNested() address: Address;
  @ValidateNested({ each: true }) addresses: Address[];
}

function declaredType(target: object, property: string): unknown {
  return Reflect.getMetadata('design:type', target, property);
}

describe('the classes of mapped types, with experimentalDecorators', () => {
  it('get the declared types of the properties they take, which their subclasses inherit', () => {
    const Picked = PickType(Query, ['page', 'address']);
    class ListQuery extends Picked {
      @IsString() sort: string;
    }

    expect(declaredType(Picked.prototype, 'page')).toBe(Number);
    expect(declaredType(Picked.prototype, 'address')).toBe(Address);
    expect(declaredType(Picked.prototype, 'search')).toBeUndefined();
    expect(declaredType(ListQuery.prototype, 'page')).toBe(Number);
    expect(declaredType(ListQuery.prototype, 'sort')).toBe(String);
    expect(declaredType(OmitType(Query, ['page']).prototype, 'search')).toBe(String);
    expect(declaredType(IntersectionType(Address, Query).prototype, 'city')).toBe(String);
  });

  it('take the declared type of a property from the classes that hold it as data, not as a getter', () => {
    class Labelled {
      @IsString() label: string;
    }
    class Computed {
      @IsInt()
      get label(): number {
        return 1;
      }
    }

    expect(declaredType(Computed.prototype, 'label')).toBe(Number);
    expect(declaredType(IntersectionType(Labelled, Computed).prototype, 'label')).toBe(String);
  });

  it('are described in JSON Schema with the declared types, as the classes they come from', () => {
    const { search, ...kept } = targetConstructorToSchema(Query).properties ?? {};
    const partial = targetConstructorToSchema(PartialType(Query));

    expect(search).toEqual({ type: ['string', 'null'] });
    expect(targetConstructorToSchema(OmitType(Query, ['search'])).properties).toEqual(kept);
    expect(kept.address).toEqual({ $ref: '#/$defs/Address' });
    expect(partial.properties?.address).toEqual({ anyOf: [{ $ref: '#/$defs/Address' }, { type: 'null' }] });
    expect(partial.properties?.addresses).toEqual({ type: ['array', 'null'], items: { type: 'object' } });
    expect(partial.required).toBeUndefined();
  });

  it('take the rules that the storage holds, and add them for a subclass without repeating them', () => {
    class UpdateQuery extends PartialType(Query) {
      @IsString() reason: string;
    }
    const rules = getMetadataStorage().getTargetValidationMetadatas(UpdateQuery, false, false);

    expect(rules.filter(rule => rule.propertyName === 'page').map(rule => rule.name ?? rule.type)).toEqual(
      expect.arrayContaining(['isInt', 'isOptional']),
    );
    expect(rules.filter(rule => rule.propertyName === 'page')).toHaveLength(2);
    expect(validateSync(Object.assign(new UpdateQuery(), { page: 'two', reason: 'r' }))[0]?.constraints).toEqual({
      isInt: 'page must be an integer number',
    });
  });
});
