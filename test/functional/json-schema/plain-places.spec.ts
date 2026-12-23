import { IsInt, IsOptional, IsString, ValidateNested } from '../../../src';
import { targetConstructorToSchema, validationMetadatasToSchemas } from '../../../src/json-schema';
import { FakeTransformerStorage } from './fake-class-transformer';

const snakeCase = { toPlain: (name: string): string => name.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`) };

describe('the places of the properties in plain objects', () => {
  it('describes a record of class-transformer, collection: Object, by the each of the rules', () => {
    class Photo {
      @IsString() title: string;
    }
    class Album {
      @ValidateNested({ each: 'record' }) photos: Record<string, Photo>;
      @IsInt({ each: 'record' }) counts: Record<string, number>;
      @IsOptional() @IsString({ each: 'record' }) labels?: Record<string, string>;
      @IsInt({ each: true }) list: Record<string, number>;
    }
    const storage = new FakeTransformerStorage()
      .type(Album, 'photos', () => Photo, { collection: Object }, Object)
      .type(Album, 'counts', () => Number, { collection: Object }, Object)
      .type(Album, 'list', () => Number, { collection: Object }, Object);
    const schema = targetConstructorToSchema(Album, { classTransformerMetadataStorage: storage });

    expect(schema.properties).toEqual({
      photos: { type: 'object', additionalProperties: { $ref: '#/$defs/Photo' } },
      counts: { type: 'object', additionalProperties: { type: 'integer' } },
      labels: { type: ['object', 'null'], additionalProperties: { type: 'string' } },
      // The validation refuses a record here, whatever class-transformer makes of it.
      list: { type: 'array', items: { type: 'integer' } },
    });
  });

  it('names the properties with the naming policy, in properties and in required, below the names of @Expose', () => {
    class Account {
      @IsString() userId: string;
      @IsInt() loginCount: number;
      @IsOptional() @IsString() displayName?: string;
    }
    const storage = new FakeTransformerStorage().expose(Account, 'loginCount', { name: 'logins' });

    expect(targetConstructorToSchema(Account, { namingPolicy: snakeCase })).toMatchObject({
      properties: { user_id: { type: 'string' }, login_count: { type: 'integer' }, display_name: {} },
      required: ['user_id', 'login_count'],
    });
    expect(
      targetConstructorToSchema(Account, { namingPolicy: snakeCase, classTransformerMetadataStorage: storage }),
    ).toMatchObject({ properties: { user_id: {}, logins: {}, display_name: {} }, required: ['user_id', 'logins'] });
    expect(
      Object.keys(
        validationMetadatasToSchemas({ classes: [Account], namingPolicy: snakeCase }).Account?.properties ?? {},
      ),
    ).toEqual(['user_id', 'login_count', 'display_name']);
  });

  it('throws, as class-transformer does, for two properties that the naming policy gives one name', () => {
    class Clash {
      @IsString() userId: string;
      @IsString() userID: string;
    }
    const upper = { toPlain: (name: string): string => name.toLowerCase() };

    expect(() => targetConstructorToSchema(Clash, { namingPolicy: upper })).toThrow(
      new TypeError(
        'The properties userId and userID of Clash take one place in plain objects, userid: give one of them another ' +
          'name or path with @Expose.',
      ),
    );
  });

  it('nests the properties of @Expose({ path }), with the objects that hold a required property required', () => {
    class Order {
      @IsString() customerName: string;
      @IsOptional() @IsString() customerEmail?: string;
      @IsOptional() @IsString() note?: string;
      @IsOptional() @IsString() street?: string;
      @IsInt() total: number;
    }
    const storage = new FakeTransformerStorage()
      .expose(Order, 'customerName', { path: ['customer', 'fullName'] })
      .expose(Order, 'customerEmail', { path: ['customer', 'contact', 'email'] })
      .expose(Order, 'street', { path: ['shipping', 'street'] });
    const schema = targetConstructorToSchema(Order, {
      classTransformerMetadataStorage: storage,
      namingPolicy: snakeCase,
    });

    expect(schema.properties).toEqual({
      customer: {
        type: 'object',
        properties: {
          fullName: { type: 'string' },
          contact: { type: 'object', properties: { email: { type: ['string', 'null'] } } },
        },
        required: ['fullName'],
      },
      note: { type: ['string', 'null'] },
      shipping: { type: 'object', properties: { street: { type: ['string', 'null'] } } },
      total: { type: 'integer' },
    });
    expect(schema.required).toEqual(['customer', 'total']);
  });

  it('throws the error of class-transformer for a path that meets the place of another property', () => {
    class Order {
      @IsString() customer: string;
      @IsString() customerName: string;
    }
    class Twice {
      @IsString() first: string;
      @IsString() second: string;
    }
    const conflict = new FakeTransformerStorage().expose(Order, 'customerName', { path: ['customer', 'fullName'] });
    const twice = new FakeTransformerStorage()
      .expose(Twice, 'first', { path: ['a', 'b'] })
      .expose(Twice, 'second', { path: ['a', 'b'] });
    const deeper = new FakeTransformerStorage()
      .expose(Twice, 'first', { path: ['a', 'b'] })
      .expose(Twice, 'second', { path: ['a', 'b', 'c'] });

    expect(() => targetConstructorToSchema(Order, { classTransformerMetadataStorage: conflict })).toThrow(
      new TypeError(
        'The properties customer and customerName of Order take one place in plain objects, customer: give one of ' +
          'them another name or path with @Expose.',
      ),
    );
    expect(() => targetConstructorToSchema(Twice, { classTransformerMetadataStorage: twice })).toThrow(
      'The properties first and second of Twice take one place in plain objects, a.b:',
    );
    expect(() => targetConstructorToSchema(Twice, { classTransformerMetadataStorage: deeper })).toThrow(
      'The properties first and second of Twice take one place in plain objects, a.b:',
    );
  });

  it('keeps the later of two properties with one name, without a naming policy, as before', () => {
    class Renamed {
      @IsString() first: string;
      @IsOptional() @IsInt() second?: number;
    }
    const storage = new FakeTransformerStorage().expose(Renamed, 'second', { name: 'first' });

    expect(targetConstructorToSchema(Renamed, { classTransformerMetadataStorage: storage })).toMatchObject({
      properties: { first: { type: ['integer', 'null'] } },
    });
  });
});
