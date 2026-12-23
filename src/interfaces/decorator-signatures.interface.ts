import type { AnyClass, ClassConstructor } from './class-constructor.type.js';
import type { ValidatorConstraintInterface } from './validator-constraint.interface.js';

/** A getter or a setter, as a standard decorator receives it, whatever its class, parameters and result. */
type AnyMethod = (this: never, ...args: never[]) => unknown;

/**
 * The context of a standard class decorator, whatever the constructor of the class: that of a class whose constructor is
 * private differs in its type for `addInitializer`.
 */
export type AnyClassContext = Omit<ClassDecoratorContext, 'addInitializer'>;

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
export type ObjectDecorator = (value: AnyClass, context?: AnyClassContext) => void;
