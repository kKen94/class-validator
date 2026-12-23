import type { AnyClass, ClassConstructor } from '../../interfaces/class-constructor.type.js';
import type { ObjectDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationArguments } from '../../interfaces/validation-arguments.interface.js';
import type { MessageFunction } from '../../interfaces/validation-options.interface.js';
import type { ValidatorConstraintInterface } from '../../interfaces/validator-constraint.interface.js';
import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { assertConstraintClass } from '../../metadata/constraint-class.js';
import { getMetadataStorage } from '../../metadata/metadata-storage.js';
import { nextPlace, setPlace } from '../../metadata/rule-places.js';
import { addStandardEntry, type StandardEntry } from '../../metadata/standard-metadata.js';
import { createValidationMetadata } from '../../metadata/validation-metadata.js';
import { isDecoratorContext } from '../../utils/decorator.util.js';

/**
 * Checks a whole object, for a rule of `@ValidateObject()` that reads several of its properties at once.
 */
export interface ObjectValidator<T extends object = object> {
  /**
   * Tells whether the object is valid. A validator declared `async` may answer with a promise. `args.value` and
   * `args.object` are the object, and `args.property` is the `property` option, or empty.
   */
  validate(object: T, args: ValidationArguments<T>): boolean | PromiseLike<boolean>;

  /**
   * The message of a failure, as a template, when neither the decorator nor the `messages` option gives one.
   */
  defaultMessage?(args: ValidationArguments<T>): string;
}

/**
 * The options of a rule of `@ValidateObject()`.
 */
export interface ObjectValidationOptions {
  /**
   * The key of its failure in `constraints`, which also names it among the rules of the class: a rule of a subclass
   * replaces an inherited rule with the same name. By default, the name of the constraint class, as
   * `@ValidatorConstraint()` gives it, else `validateObject`.
   */
  name?: string;

  /**
   * Whether the validator object may answer with a promise, so that validateSync skips it. A constraint class says so
   * in `@ValidatorConstraint({ async: true })`.
   */
  async?: boolean;

  /**
   * The constraints of the rule, which the validator reads from `args.constraints`, and messages as `$constraint1`,
   * `$constraint2` and so on.
   */
  constraints?: unknown[];

  /**
   * The properties that the rule reads: it runs once none of them failed. By default, every property of the object.
   */
  properties?: readonly string[];

  /**
   * The property whose error reports a failure of the rule. By default, the object itself, as an error whose
   * `property` is empty. It does not whitelist the property: `@Allow()` does.
   */
  property?: string;

  /**
   * The message of a failure, as a template or as a function that returns one.
   */
  message?: string | MessageFunction;

  /**
   * The groups of the rule, which apply as those of the rules of properties do.
   */
  groups?: string[];

  /**
   * Whether the rule applies whatever the groups of the validation.
   */
  always?: boolean;

  /**
   * Data that the error of the rule holds when the rule fails, as it is, under its key in `ValidationError.contexts`,
   * as the `context` option of the other rules.
   */
  context?: unknown;
}

const DECORATOR = '@ValidateObject()';
const MISPLACED = `${DECORATOR} decorates a class.`;

/**
 * The rule that `@ValidateObject()` adds to a class, without its class.
 *
 * @param validator - What performs it, which a cycle of imports can leave undefined.
 */
function objectRuleEntry(
  validator:
    | ObjectValidator<never>
    | ClassConstructor<ValidatorConstraintInterface>
    | (() => ClassConstructor<ValidatorConstraintInterface>)
    | undefined,
  options: ObjectValidationOptions | undefined,
): StandardEntry {
  const entry: StandardEntry = {
    type: ValidationTypes.OBJECT_VALIDATION,
    name: options?.name,
    propertyName: '',
    constraints: options?.constraints,
    validationOptions: {
      message: options?.message,
      groups: options?.groups,
      always: options?.always,
      context: options?.context,
    },
    properties: options?.properties === undefined ? undefined : [...options.properties],
    errorProperty: options?.property === '' ? undefined : options?.property,
  };
  if (typeof validator === 'function' || validator === undefined) {
    assertConstraintClass(validator, '@ValidateObject(() => IsUnique)');
    return { ...entry, constraintCls: validator };
  }
  if (typeof (validator as Partial<ObjectValidator> | null)?.validate !== 'function') {
    throw new TypeError(
      `${DECORATOR} takes an object with a validate method, or a class decorated with @ValidatorConstraint.`,
    );
  }
  // The validator receives the object as its value: the rule stores it as the validator of any rule.
  return { ...entry, validator: validator as ValidatorConstraintInterface, async: options?.async };
}

/**
 * Adds a rule of the whole object to a class, for the checks that read several properties at once, such as two dates
 * in order, or one lookup for several properties. It runs after the rules of the properties, once those it reads have
 * passed, and receives the object as its value. A failure is reported on the object, as an error whose `property` is
 * empty, or on the property that the `property` option names. The rules of a class run in the order they are written,
 * those of its ancestors first.
 *
 * ```typescript
 * @ValidateObject(
 *   { validate: (booking: Booking) => booking.start < booking.end },
 *   { name: 'startBeforeEnd', message: 'end must come after start', properties: ['start', 'end'], property: 'end' },
 * )
 * class Booking {
 *   @IsDate() start!: Date;
 *   @IsDate() end!: Date;
 * }
 * ```
 *
 * @param validator - An object with a `validate(object, args)` method, used as it is, or a class decorated with
 *   `@ValidatorConstraint()`, which the container gives, so that it can receive the services it queries. When a cycle
 *   of imports leaves the class undefined, give an arrow function that returns it.
 * @param options - Its name, message, groups, the properties it reads and the property it reports on.
 */
export function ValidateObject<T extends object>(
  validator:
    | ObjectValidator<T>
    | ClassConstructor<ValidatorConstraintInterface>
    | (() => ClassConstructor<ValidatorConstraintInterface>),
  options?: ObjectValidationOptions,
): ObjectDecorator {
  const entry = objectRuleEntry(validator, options);
  const place = nextPlace();
  const decorate = (value: unknown, context?: unknown): void => {
    if (isDecoratorContext(context)) {
      if (context.kind !== 'class') throw new TypeError(MISPLACED);
      addStandardEntry(DECORATOR, context, entry, place);
    } else {
      // A member decorator of experimentalDecorators receives a prototype or a class, and then the member's key.
      if (typeof value !== 'function' || context !== undefined) throw new TypeError(MISPLACED);
      const metadata = createValidationMetadata({ ...entry, target: value as AnyClass });
      setPlace(metadata, place);
      getMetadataStorage().addValidationMetadata(metadata);
    }
  };
  // One implementation serves both decorator implementations; the signatures say which arguments each passes.
  return decorate;
}
