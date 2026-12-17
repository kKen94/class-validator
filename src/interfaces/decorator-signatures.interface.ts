import type { AnyClass, ClassConstructor } from './class-constructor.type.js';
import type { ValidatorConstraintInterface } from './validator-constraint.interface.js';

/** A getter or a setter, as a standard decorator receives it, whatever its class, parameters and result. */
type AnyMethod = (this: never, ...args: never[]) => unknown;

/**
 * A validation decorator for fields, `accessor` fields, getters and setters, such as `@IsString()`. It works with the
 * standard decorators of TypeScript 5.2 and later, and with `experimentalDecorators`. Methods have no value to
 * validate: standard decorators refuse them at compile time, and `experimentalDecorators` when the class is defined.
 */
export interface MemberDecorator {
  (value: undefined, context: ClassFieldDecoratorContext): void;
  (value: ClassAccessorDecoratorTarget<unknown, unknown>, context: ClassAccessorDecoratorContext): void;
  (value: AnyMethod, context: ClassGetterDecoratorContext | ClassSetterDecoratorContext): void;
  (target: object, propertyKey: string | symbol, descriptor?: PropertyDescriptor): void;
}

/**
 * The decorator of constraint classes, `@ValidatorConstraint()`. It works with the standard decorators of TypeScript
 * 5.2 and later, and with `experimentalDecorators`.
 */
export type ConstraintClassDecorator = (
  value: ClassConstructor<ValidatorConstraintInterface>,
  context?: ClassDecoratorContext,
) => void;

/**
 * A decorator of classes, such as `@ValidateObject()`. It works with the standard decorators of TypeScript 5.2 and
 * later, which pass a context, and with `experimentalDecorators`, which pass the class only; on a member it fails to
 * compile.
 */
export type ObjectDecorator = (value: AnyClass, context?: ClassDecoratorContext) => void;
