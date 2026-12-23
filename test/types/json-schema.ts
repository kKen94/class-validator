// The types of the JSON Schema entry, with the strict settings of the library and either implementation of decorators.
import { defaultMetadataStorage, snakeCaseNaming, type ClassTransformOptions } from '@kken94/class-transformer';
import { IsString } from '../../src/index.js';
import type { AnyClass, ValidationMetadata } from '../../src/index.js';
import {
  JSONSchema,
  defaultConverters,
  targetConstructorToSchema,
  validationMetadatasToSchemas,
} from '../../src/json-schema/index.js';
import type {
  ClassTransformerDiscriminator,
  ClassTransformerMetadataStorage,
  ClassTransformerOptions,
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
class Sealed {
  @IsString() name = '';

  private constructor() {}

  static make(): Sealed {
    return new Sealed();
  }
}
void Sealed.make;
targetConstructorToSchema(Sealed);
// @ts-expect-error: a function that returns a class is no class.
targetConstructorToSchema(() => Sealed);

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
  expectType<{ schema: JsonSchema; required: boolean }[]>(context.listsOf(metadata));
  return context.schemaOf(String);
};
validationMetadatasToSchemas({ additionalConverters: { isName: converter, isCode: { type: 'string' } } });

// The default converters are read-only.
// @ts-expect-error: they cannot be replaced.
defaultConverters.isString = converter;

const decoratorSchema: DecoratorSchema = (current, options) => ({ ...current, title: options.schemaNameField });
expectType<DecoratorSchema>(decoratorSchema);

// The storage of class-transformer fits the option, and so do the options of its transformations.
const storage: ClassTransformerMetadataStorage = defaultMetadataStorage;
expectType<ClassTransformerDiscriminator | undefined>(storage.findDiscriminator(Profile));
const transformOptions: ClassTransformOptions = {
  groups: ['admin'],
  version: 2,
  strategy: 'excludeAll',
  excludePrefixes: ['_'],
  exposeNullFields: false,
  namingPolicy: snakeCaseNaming,
};
targetConstructorToSchema(Profile, {
  classTransformerMetadataStorage: defaultMetadataStorage,
  classTransformerOptions: transformOptions,
});
// Its type function may give BigInt, whose constructor cannot be called with new.
expectType<AnyClass | BigIntConstructor | undefined>(storage.findDeclaredType(Profile, 'name')?.type);

// Without the storage, a naming policy is enough.
const options: ClassTransformerOptions = { namingPolicy: { toPlain: name => name.toUpperCase() } };
targetConstructorToSchema(Profile, { classTransformerOptions: options });
// @ts-expect-error: the naming policy is one of the options of class-transformer.
targetConstructorToSchema(Profile, { namingPolicy: snakeCaseNaming });
