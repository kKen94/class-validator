/*! Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { AnyClass } from '../../interfaces/class-constructor.type.js';

// What the schemas read of @kken94/class-transformer, whose types the declarations of this package cannot name: it is an
// optional peer dependency.

/**
 * The options of class-transformer that decide which properties a plain object has, and under which names: those that
 * the application gives to `plainToInstance` or to `instanceToPlain`, with the meaning that they have there.
 */
export interface ClassTransformerOptions {
  /** The groups of the transformation, for the `groups` of `@Expose` and `@Exclude`. */
  groups?: string[];

  /** The version of the transformation, for the `since` and `until` of `@Expose` and `@Exclude`. */
  version?: number;

  /** How the properties without a decorator are treated when no class says it. */
  strategy?: 'excludeAll' | 'exposeAll' | 'none';

  /** Whether the properties that no decorator exposes are left out. */
  excludeExtraneousValues?: boolean;

  /** The properties whose names start with one of these prefixes are left out. */
  excludePrefixes?: string[];

  /** Whether `@Expose` and `@Exclude` are ignored. */
  ignoreDecorators?: boolean;

  /** With false, the properties that are null are left out of the plain objects, and null counts as missing. */
  exposeNullFields?: boolean;

  /** Names the properties in the plain objects, as `snakeCaseNaming` of class-transformer does. */
  namingPolicy?: {
    /** The name that a property takes in plain objects. */
    toPlain(propertyName: string): string;
  };
}

/**
 * The classes that a value can have, told apart by a property of its plain object.
 */
export interface ClassTransformerDiscriminator {
  /** The property of the plain object that holds the name of the class. */
  readonly property: string;

  /** The classes, each with the name that stands for it. */
  readonly subTypes: readonly {
    /** The value of the property for this class. */
    readonly name: string | number;
    /** The class. */
    readonly value: AnyClass;
  }[];

  /** The class of the values with any other name, or without one; undefined when those are refused. */
  readonly fallback: AnyClass | undefined;
}

/**
 * The part of the metadata storage of class-transformer that the schemas read. Pass the `defaultMetadataStorage` of
 * `@kken94/class-transformer`.
 */
export interface ClassTransformerMetadataStorage {
  /**
   * Where a property is in the plain objects of a transformation: its keys, and whether some of the objects may lack it;
   * undefined when the transformation leaves it out.
   */
  findPlainPlace(
    target: AnyClass,
    propertyName: string,
    transformationType: number,
    options?: ClassTransformerOptions,
  ):
    | {
        /** The keys that lead to the value: one name, or the `path` of `@Expose`. */
        readonly path: readonly string[];
        /** Whether a condition of `@Exclude` may leave the property out. */
        readonly conditional: boolean;
      }
    | undefined;

  /** What `@Type` says of a property, whatever its value is; undefined without `@Type`. */
  findDeclaredType(
    target: AnyClass,
    propertyName: string,
  ):
    | {
        /** The class of the value, or of the items of its collection; undefined when only the value can tell it. */
        readonly type: AnyClass | BigIntConstructor | undefined;
        /** The collection that holds the values; Object for a record. */
        readonly collection: AnyClass | undefined;
      }
    | undefined;

  /** The discriminator that `@Type` gives to a property; without a property, the one of `@Discriminator` on the class. */
  findDiscriminator(target: AnyClass, propertyName?: string): ClassTransformerDiscriminator | undefined;
}
