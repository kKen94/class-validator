/* eslint-disable @typescript-eslint/no-explicit-any -- the signatures accept members of any type, as the decorator types of TypeScript do. */
import type { ClassConstructor } from '../class-constructor.type.js';
import type { ValidatorConstraintInterface } from '../validation/ValidatorConstraintInterface.js';

/** A getter or a setter, as a standard decorator receives it. */
type AnyMethod = (this: any, ...args: any[]) => any;

/**
 * A validation decorator for fields, `accessor` fields, getters and setters, such as `@IsString()`. It works with the
 * standard decorators of TypeScript 5.2 and later, and with `experimentalDecorators`. Methods have no value to
 * validate: standard decorators refuse them at compile time, and `experimentalDecorators` when the class is defined.
 */
export interface MemberDecorator {
  (value: undefined, context: ClassFieldDecoratorContext): void;
  (value: ClassAccessorDecoratorTarget<any, any>, context: ClassAccessorDecoratorContext): void;
  (value: AnyMethod, context: ClassGetterDecoratorContext | ClassSetterDecoratorContext): void;
  (target: object, propertyKey: string | symbol, descriptor?: PropertyDescriptor): void;
}

/**
 * The decorator of constraint classes, `@ValidatorConstraint()`. It works with the standard decorators of TypeScript
 * 5.2 and later, and with `experimentalDecorators`.
 */
export type ConstraintClassDecorator = (
  value: ClassConstructor<ValidatorConstraintInterface>,
  context?: ClassDecoratorContext
) => void;
