// The types of the JSON Schema entry, with the strict settings of the library and either implementation of decorators.
import { IsString } from '../../src/index.js';
import type { AnyClass, ValidationMetadata } from '../../src/index.js';
import {
  JSONSchema,
  defaultConverters,
  targetConstructorToSchema,
  validationMetadatasToSchemas,
} from '../../src/json-schema/index.js';
import type {
  ClassTransformerMetadataStorage,
  DecoratorSchema,
  JsonSchema,
  JsonSchemaOptions,
  SchemaConverter,
  SchemaConverterContext,
} from '../../src/json-schema/index.js';

declare function expectType<T>(value: T): void;

// @JSONSchema decorates classes, fields, accessor fields, getters and setters.
@JSONSchema({ title: 'Profile' })
class Profile {
  @JSONSchema({ description: 'The name' })
  @IsString()
  name = '';

  @JSONSchema(schema => ({ ...schema, examples: ['Ada'] }))
  accessor nickname = '';

  @JSONSchema({ readOnly: true })
  get label(): string {
    return this.name;
  }

  set label(value: string) {
    this.name = value;
  }

  @JSONSchema({ writeOnly: true })
  set secret(value: string) {
    this.name = value;
  }
}

expectType<Record<string, JsonSchema>>(validationMetadatasToSchemas());
expectType<Record<string, JsonSchema>>(validationMetadatasToSchemas({ classes: [Profile] }));
expectType<JsonSchema>(targetConstructorToSchema(Profile));

// An abstract class has a schema too.
abstract class Shape {
  @IsString() kind = '';
}
targetConstructorToSchema(Shape);

// The $ref of a schema: a prefix of its name, or a function of it.
targetConstructorToSchema(Profile, { refPointerPrefix: '#/components/schemas/' });
targetConstructorToSchema(Profile, { refPointerPrefix: name => `${name}.schema.json` });
// @ts-expect-error: the direction is input or output.
targetConstructorToSchema(Profile, { direction: 'both' });

// A schema has the keywords of JSON Schema 2020-12, and any other keyword, such as an extension.
const schema: JsonSchema = { type: ['string', 'null'], minLength: 1, 'x-internal': true };
// @ts-expect-error: str is no type of JSON Schema.
const wrongType: JsonSchema = { type: 'str' };
expectType<JsonSchema>(wrongType);
expectType<JsonSchema>(schema);

// A converter gets the rule, the options and a context that references the schemas of other classes.
const converter: SchemaConverter = (metadata, options, context) => {
  expectType<ValidationMetadata>(metadata);
  expectType<JsonSchemaOptions>(options);
  expectType<SchemaConverterContext>(context);
  expectType<AnyClass>(context.target);
  return context.schemaOf(String);
};
validationMetadatasToSchemas({ additionalConverters: { isName: converter, isCode: { type: 'string' } } });

// The default converters are read-only.
// @ts-expect-error: they cannot be replaced.
defaultConverters.isString = converter;

const decoratorSchema: DecoratorSchema = (current, options) => ({ ...current, title: options.schemaNameField });
expectType<DecoratorSchema>(decoratorSchema);

/**
 * The public methods of the metadata storage of @kken94/class-transformer 1.0.0 that the generation reads, with
 * their types, as that package declares them. Its defaultMetadataStorage must fit the option.
 */
declare class ClassTransformerStorage {
  findTypeMetadata(
    target: AnyClass,
    propertyName: string,
  ):
    | {
        target: AnyClass;
        propertyName: string;
        reflectedType: AnyClass | undefined;
        typeFunction: (options: {
          newObject: unknown;
          object: Record<string, unknown>;
          property: string | undefined;
        }) => AnyClass;
        options: {
          discriminator?: {
            property: string;
            subTypes: { name: string | number; value: new (...args: never[]) => unknown }[];
          };
          keepDiscriminatorProperty?: boolean;
          collection?: MapConstructor | ObjectConstructor | (new () => Set<unknown> | unknown[]);
        };
      }
    | undefined;
  findExcludeMetadata(
    target: AnyClass,
    propertyName: string,
  ):
    | { target: AnyClass; propertyName: string | undefined; options: { toClassOnly?: boolean; toPlainOnly?: boolean } }
    | undefined;
  findExposeMetadata(
    target: AnyClass,
    propertyName: string,
  ):
    | {
        target: AnyClass;
        propertyName: string | undefined;
        options: {
          name?: string;
          path?: readonly string[];
          since?: number;
          until?: number;
          groups?: string[];
          toClassOnly?: boolean;
          toPlainOnly?: boolean;
        };
      }
    | undefined;
  getStrategy(target: AnyClass): 'excludeAll' | 'exposeAll' | 'none';
}
declare const defaultMetadataStorage: ClassTransformerStorage;
const storage: ClassTransformerMetadataStorage = defaultMetadataStorage;
targetConstructorToSchema(Profile, { classTransformerMetadataStorage: storage });
