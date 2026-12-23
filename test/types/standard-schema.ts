// The types of the Standard Schema validators, and the copy of the types of the specification.
import type {
  StandardJSONSchemaV1 as PublishedJSONSchema,
  StandardSchemaV1 as PublishedSchema,
  StandardTypedV1 as PublishedTyped,
} from '@standard-schema/spec';
import { IsString, toStandardSchema } from '../../src/index.js';
import type { StandardSchemaOptions, StandardSchemaV1 } from '../../src/index.js';
import type { StandardJSONSchemaV1, StandardTypedV1 } from '../../src/interfaces/standard-schema.type.js';
import type { Equal } from './equal.js';

// The copy and the types of @standard-schema/spec are assignable both ways, so that a change of either shows here.
declare const copiedSchema: StandardSchemaV1<string, number>;
declare const publishedSchema: PublishedSchema<string, number>;
export const schemaToPublished: PublishedSchema<string, number> = copiedSchema;
export const schemaFromPublished: StandardSchemaV1<string, number> = publishedSchema;

declare const copiedTyped: StandardTypedV1<string, number>;
declare const publishedTyped: PublishedTyped<string, number>;
export const typedToPublished: PublishedTyped<string, number> = copiedTyped;
export const typedFromPublished: StandardTypedV1<string, number> = publishedTyped;

declare const copiedJSONSchema: StandardJSONSchemaV1<string, number>;
declare const publishedJSONSchema: PublishedJSONSchema<string, number>;
export const jsonSchemaToPublished: PublishedJSONSchema<string, number> = copiedJSONSchema;
export const jsonSchemaFromPublished: StandardJSONSchemaV1<string, number> = publishedJSONSchema;

declare const copiedIssue: StandardSchemaV1.Issue;
declare const publishedIssue: PublishedSchema.Issue;
export const issueToPublished: PublishedSchema.Issue = copiedIssue;
export const issueFromPublished: StandardSchemaV1.Issue = publishedIssue;

// A class validator takes any input, and gives an instance of the class.
class User {
  @IsString()
  name = '';
}
export const userSchema: StandardSchemaV1<unknown, User> = toStandardSchema(User, {
  transform: plain => Object.assign(new User(), plain),
  validator: { whitelist: true },
});
export const outputIsUser: Equal<StandardSchemaV1.InferOutput<typeof userSchema>, User> = true;
export const inputIsUnknown: Equal<StandardSchemaV1.InferInput<typeof userSchema>, unknown> = true;
export const transformMayBeAsync: StandardSchemaOptions<User> = { transform: plain => Promise.resolve(plain as User) };

// An abstract class, such as the one that the classes of a hierarchy extend, when the transform builds its subclasses.
abstract class Shape {
  @IsString()
  kind = '';
}
class Circle extends Shape {}
export const shapeSchema: StandardSchemaV1<unknown, Shape> = toStandardSchema(Shape, {
  transform: plain => Object.assign(new Circle(), plain),
});

// A class whose constructor is private.
class Token {
  @IsString()
  text = '';

  private constructor(text: string) {
    this.text = text;
  }

  static parse(plain: { text?: unknown }): Token {
    return new Token(String(plain.text));
  }
}
export const tokenSchema: StandardSchemaV1<unknown, Token> = toStandardSchema(Token, {
  transform: (plain: object) => Token.parse(plain),
});
// @ts-expect-error: a function that returns a class is no class.
toStandardSchema(() => Token);

// @ts-expect-error: the transform builds an instance of the class.
toStandardSchema(User, { transform: () => 'Ann' });
// @ts-expect-error: the transform receives an object, which validation never gives it otherwise.
toStandardSchema(User, { transform: (plain: string) => Object.assign(new User(), { name: plain }) });
