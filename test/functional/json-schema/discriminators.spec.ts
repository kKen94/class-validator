import {
  Discriminator,
  DiscriminatorError,
  Type,
  defaultMetadataStorage,
  instanceToPlain,
  plainToInstance,
} from '@kken94/class-transformer';
import { IsInstance, IsInt, IsOptional, IsString, ValidateNested } from '../../../src';
import type { AnyClass } from '../../../src';
import { JSONSchema, targetConstructorToSchema } from '../../../src/json-schema';
import type { JsonSchema, JsonSchemaOptions } from '../../../src/json-schema';

/** The schema of a class, as the storage of class-transformer says that its plain objects are. */
function schemaOf(target: AnyClass, options: JsonSchemaOptions = {}): JsonSchema {
  return targetConstructorToSchema(target, { classTransformerMetadataStorage: defaultMetadataStorage, ...options });
}

describe('the discriminator of a property', () => {
  class Dog {
    @IsString() bark: string;
  }
  class Cat {
    @IsOptional() @IsString() meow: string;
  }
  class Fish {
    @IsInt() depth: number;
  }
  const subTypes = [
    { name: 'dog', value: Dog },
    { name: 'cat', value: Cat },
  ];

  class Owner {
    @ValidateNested()
    @Type(() => Object, { discriminator: { property: 'kind', subTypes } })
    pet: Dog | Cat;
  }

  it('describes the subtypes, each with its value of the property', () => {
    const schema = schemaOf(Owner);

    expect(schema.properties?.pet).toEqual({
      oneOf: [
        { $ref: '#/$defs/Dog', properties: { kind: { const: 'dog' } }, required: ['kind'] },
        { $ref: '#/$defs/Cat', properties: { kind: { const: 'cat' } }, required: ['kind'] },
      ],
      discriminator: { propertyName: 'kind', mapping: { dog: '#/$defs/Dog', cat: '#/$defs/Cat' } },
    });
    expect(Object.keys(schema.$defs ?? {})).toEqual(['Dog', 'Cat']);
  });

  it('maps its values to references only, so not with the inline option', () => {
    expect(schemaOf(Owner, { inline: true })).toEqual({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: {
        pet: {
          oneOf: [
            {
              type: 'object',
              properties: { bark: { type: 'string' }, kind: { const: 'dog' } },
              required: ['bark', 'kind'],
            },
            {
              type: 'object',
              properties: { meow: { type: ['string', 'null'] }, kind: { const: 'cat' } },
              required: ['kind'],
            },
          ],
          discriminator: { propertyName: 'kind' },
        },
      },
      required: ['pet'],
    });
  });

  it('describes each item of a list', () => {
    class Shelter {
      @ValidateNested({ each: true })
      @Type(() => Object, { discriminator: { property: 'kind', subTypes: [{ name: 1, value: Dog }] } })
      pets: Dog[];
    }

    expect(schemaOf(Shelter).properties?.pets).toEqual({
      type: 'array',
      items: {
        oneOf: [{ $ref: '#/$defs/Dog', properties: { kind: { const: 1 } }, required: ['kind'] }],
        discriminator: { propertyName: 'kind', mapping: { 1: '#/$defs/Dog' } },
      },
    });
  });

  it('gives the fallback the other names and none at all, without the keyword that would refuse them', () => {
    class Tank {
      @ValidateNested()
      @Type(() => Object, { discriminator: { property: 'kind', subTypes, fallback: () => Fish } })
      animal: Dog | Cat | Fish;
    }

    expect(schemaOf(Tank).properties?.animal).toEqual({
      oneOf: [
        { $ref: '#/$defs/Dog', properties: { kind: { const: 'dog' } }, required: ['kind'] },
        { $ref: '#/$defs/Cat', properties: { kind: { const: 'cat' } }, required: ['kind'] },
        {
          $ref: '#/$defs/Fish',
          not: { properties: { kind: { enum: ['dog', 'cat'] } }, required: ['kind'] },
        },
      ],
    });
    for (const animal of [{ kind: 'shark', depth: 3 }, { depth: 3 }]) {
      expect(plainToInstance(Tank, { animal }).animal).toBeInstanceOf(Fish);
    }
  });

  it('is the schema of the class that @Type() gives when it names no subtype and no fallback', () => {
    class Bowl {
      @ValidateNested()
      @Type(() => Fish, { discriminator: { property: 'kind', subTypes: [] } })
      animal: Fish;
    }

    expect(schemaOf(Bowl).properties?.animal).toEqual({ $ref: '#/$defs/Fish' });
  });

  it('is the schema of the fallback when it names no subtype', () => {
    class Bowl {
      @ValidateNested()
      @Type(() => Object, { discriminator: { property: 'kind', subTypes: [], fallback: () => Fish } })
      animal: Fish;
    }

    expect(schemaOf(Bowl).properties?.animal).toEqual({ $ref: '#/$defs/Fish' });
  });
});

describe('the discriminator of a class', () => {
  @Discriminator({
    property: 'kind',
    subTypes: () => [
      { name: 'circle', value: Circle },
      { name: 'square', value: Square },
    ],
  })
  abstract class Shape {
    @IsString() label = 'shape';
  }
  class Circle extends Shape {
    @IsInt() radius = 1;
  }
  class Square extends Shape {
    @IsInt() side = 2;
  }
  class Drawing {
    @ValidateNested() @Type(() => Shape) main: Shape = new Circle();
    @ValidateNested({ each: true }) @Type(() => Shape) others: Shape[] = [new Square()];
  }

  const union = {
    oneOf: [
      { $ref: '#/$defs/Circle', properties: { kind: { const: 'circle' } }, required: ['kind'] },
      { $ref: '#/$defs/Square', properties: { kind: { const: 'square' } }, required: ['kind'] },
    ],
    discriminator: { propertyName: 'kind', mapping: { circle: '#/$defs/Circle', square: '#/$defs/Square' } },
  };

  it('makes the class a component of its own, which the properties reference', () => {
    const schema = schemaOf(Drawing);

    expect(schema.properties).toEqual({
      main: { $ref: '#/$defs/Shape' },
      others: { type: 'array', items: { $ref: '#/$defs/Shape' } },
    });
    expect(schema.$defs?.Shape).toEqual(union);
    expect(schemaOf(Shape)).toMatchObject(union);
  });

  it('gives a subtype by itself its own name: the output always has it, and the input may leave it out', () => {
    const properties = { label: { type: 'string' }, radius: { type: 'integer' }, kind: { const: 'circle' } };

    expect(schemaOf(Circle, { direction: 'output' })).toMatchObject({
      properties,
      required: ['label', 'radius', 'kind'],
    });
    expect(instanceToPlain(new Circle())).toEqual({ label: 'shape', radius: 1, kind: 'circle' });

    const input = schemaOf(Circle);
    expect(input).toMatchObject({ properties });
    expect(input.required).toBeUndefined();
    expect(plainToInstance(Circle, { label: 'a', radius: 1 })).toBeInstanceOf(Circle);
    expect(() => plainToInstance(Circle, { kind: 'square', label: 'a', radius: 1 })).toThrow(DiscriminatorError);
  });

  it('gives a subtype with several names any of them', () => {
    @Discriminator({
      property: 'type',
      subTypes: () => [
        { name: 'mail', value: Mail },
        { name: 'e-mail', value: Mail },
        { name: 'sms', value: Sms },
      ],
    })
    abstract class Message {}
    class Mail extends Message {
      @IsString() subject: string;
    }
    class Sms extends Message {
      @IsString() text: string;
    }

    expect(schemaOf(Mail).properties?.type).toEqual({ enum: ['mail', 'e-mail'] });
    expect(schemaOf(Message).oneOf).toHaveLength(3);
  });

  it('writes the schema of a class that is one of its own subtypes in place, without the keyword', () => {
    @Discriminator({
      property: 'role',
      subTypes: () => [
        { name: 'user', value: User },
        { name: 'admin', value: Admin },
      ],
    })
    class User {
      @IsString() name: string;
    }
    class Admin extends User {
      @IsInt() level: number;
    }

    expect(schemaOf(User)).toEqual({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      oneOf: [
        {
          type: 'object',
          properties: { name: { type: 'string' }, role: { const: 'user' } },
          required: ['name', 'role'],
        },
        { $ref: '#/$defs/Admin', properties: { role: { const: 'admin' } }, required: ['role'] },
      ],
      $defs: {
        Admin: {
          type: 'object',
          properties: { name: { type: 'string' }, level: { type: 'integer' }, role: { const: 'admin' } },
          required: ['name', 'level'],
        },
      },
    });
  });

  it('lets a class that is its own fallback have any name', () => {
    @Discriminator({
      property: 'kind',
      subTypes: () => [{ name: 'known', value: Known }],
      fallback: () => Unknown,
    })
    abstract class Event {}
    class Known extends Event {
      @IsInt() code: number;
    }
    class Unknown extends Event {
      @IsString() text: string;
    }

    expect(schemaOf(Unknown)).toMatchObject({ properties: { text: { type: 'string' } }, required: ['text'] });
    expect(schemaOf(Unknown).properties).not.toHaveProperty('kind');
    expect(plainToInstance(Unknown, { kind: 'anything', text: 'a' })).toBeInstanceOf(Unknown);
    expect(schemaOf(Event)).toMatchObject({
      oneOf: [
        { $ref: '#/$defs/Known', properties: { kind: { const: 'known' } }, required: ['kind'] },
        { $ref: '#/$defs/Unknown', not: { properties: { kind: { enum: ['known'] } }, required: ['kind'] } },
      ],
    });
    expect(schemaOf(Event)).not.toHaveProperty('discriminator');
  });

  it('gives the other names to a fallback, next to a class that is its only subtype', () => {
    @Discriminator({ property: 'kind', subTypes: () => [{ name: 'note', value: Note }], fallback: () => Unknown })
    class Note {
      @IsString() text: string;
    }
    class Unknown extends Note {}

    expect(schemaOf(Note).oneOf).toEqual([
      expect.objectContaining({ required: ['text', 'kind'] }),
      { $ref: '#/$defs/Unknown', not: { properties: { kind: { enum: ['note'] } }, required: ['kind'] } },
    ]);
  });

  it('lets a class that is also one of the subtypes have any name, when it is the fallback', () => {
    @Discriminator({
      property: 'kind',
      subTypes: () => [
        { name: 'text', value: Text },
        { name: 'image', value: Image },
      ],
      fallback: () => Text,
    })
    abstract class Block {}
    class Text extends Block {
      @IsString() body: string;
    }
    class Image extends Block {
      @IsString() url: string;
    }

    expect(schemaOf(Text).properties).toEqual({ body: { type: 'string' } });
    expect(plainToInstance(Text, { kind: 'anything', body: 'a' })).toBeInstanceOf(Text);
    expect(schemaOf(Image).properties).toEqual({ url: { type: 'string' }, kind: { const: 'image' } });
  });

  it('describes a class that it does not list by its own properties', () => {
    class Triangle extends Shape {
      @IsInt() base: number;
    }

    expect(schemaOf(Triangle)).toMatchObject({
      type: 'object',
      properties: { label: { type: 'string' }, base: { type: 'integer' } },
      required: ['base'],
    });
    expect(schemaOf(Triangle).properties).not.toHaveProperty('kind');
  });

  it('comes after the discriminator of the property', () => {
    class Badge {
      @ValidateNested()
      @Type(() => Shape, { discriminator: { property: 'form', subTypes: [{ name: 'round', value: Circle }] } })
      shape: Shape;
    }

    expect(schemaOf(Badge).properties?.shape).toMatchObject({
      oneOf: [{ $ref: '#/$defs/Circle', properties: { form: { const: 'round' } }, required: ['form'] }],
      discriminator: { propertyName: 'form' },
    });
  });

  it('keeps the @JSONSchema() of the class on the whole component', () => {
    @JSONSchema({ title: 'Any vehicle' })
    @Discriminator({ property: 'kind', subTypes: () => [{ name: 'car', value: Car }] })
    abstract class Vehicle {}
    class Car extends Vehicle {
      @IsInt() doors: number;
    }

    expect(schemaOf(Vehicle)).toMatchObject({ title: 'Any vehicle', oneOf: [{ $ref: '#/$defs/Car' }] });
  });

  it('is what @IsInstance() references, also for a class without rules', () => {
    @Discriminator({ property: 'kind', subTypes: () => [{ name: 'a', value: First }] })
    abstract class Base {}
    class First extends Base {
      @IsInt() size: number;
    }
    class Holder {
      @IsInstance(Base) value: Base;
    }

    expect(schemaOf(Holder).properties).toEqual({ value: { $ref: '#/$defs/Base' } });
  });
});
