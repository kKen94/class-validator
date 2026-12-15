import type { AnyClass, ClassConstructor } from '../interfaces/class-constructor.type.js';
import { getFromContainer } from './container.js';
import { getMetadataStorage } from '../metadata/metadata-storage.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import { classOf, convertToArray, isPromise } from '../utils/index.js';
import type { ValidationArguments } from '../interfaces/validation-arguments.interface.js';
import { ValidationError } from './validation-error.js';
import { ValidationTypes } from '../constants/validation-types.constant.js';
import { replaceMessageSpecialTokens } from '../utils/validation.util.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';

/**
 * The objects and collections whose validation is in progress, from the innermost one up to the root. A nested value
 * found among them closes a cycle. A path, unlike a set of every object seen, still validates an object that two
 * properties share at both places.
 */
interface Path {
  readonly value: object;
  readonly parent: Path | undefined;
}

/** The condition of `@ValidateIf` and `@IsOptional`, kept as the first constraint of their rule. */
type Condition = (object: object, value: unknown) => boolean;

/**
 * The rules by property of an object whose class has none. Without a prototype, keys such as `constructor` find no
 * rules either.
 */
const NO_RULES = Object.freeze(Object.create(null) as Record<string, ValidationMetadata[]>);

function isInPath(path: Path | undefined, value: object): boolean {
  for (let node = path; node !== undefined; node = node.parent) if (node.value === value) return true;
  return false;
}

function isCollection(value: unknown): value is unknown[] | Set<unknown> | Map<unknown, unknown> {
  return Array.isArray(value) || value instanceof Set || value instanceof Map;
}

function hasConstraints(error: ValidationError): boolean {
  return error.constraints !== undefined && Object.keys(error.constraints).length > 0;
}

function argumentsOf(object: object, value: unknown, metadata: ValidationMetadata): ValidationArguments {
  return {
    targetName: classOf(object)?.name ?? '',
    property: metadata.propertyName,
    object,
    value,
    constraints: metadata.constraints,
  };
}

/**
 * Removes the errors of the values that passed, and the empty constraints of those whose nested values failed.
 */
export function stripEmptyErrors(errors: ValidationError[]): ValidationError[] {
  return errors.filter(error => {
    if (error.children) error.children = stripEmptyErrors(error.children);
    if (error.constraints && Object.keys(error.constraints).length > 0) return true;
    // Most errors belong to values that passed, and go as they are: deleting a key of each would turn it into a slow
    // dictionary object, which made validation a third slower.
    if (!error.children?.length) return false;
    delete error.constraints;
    return true;
  });
}

/**
 * One validation of an object and of the values nested in it.
 */
export class ValidationExecutor {
  readonly #storage = getMetadataStorage();
  readonly #options: ValidatorOptions;
  /** Set for validateSync, which skips async validators and the values of `@ValidatePromise` properties. */
  readonly #sync: boolean;
  readonly #exposeTarget: boolean;
  readonly #exposeValue: boolean;
  /** The work that validate waits for: async validators, and the values of `@ValidatePromise` properties. */
  readonly #pending: Promise<void>[] = [];
  /** The first error thrown by pending work. */
  #failure: { reason: unknown } | undefined;

  constructor(options: ValidatorOptions | undefined, sync: boolean) {
    this.#options = options ?? {};
    this.#sync = sync;
    const { target, value } = this.#options.validationError ?? {};
    this.#exposeTarget = target ?? false;
    this.#exposeValue = value ?? true;
  }

  /**
   * Validates a value and returns the list that receives its errors. The errors of async validators arrive by the
   * time settled resolves.
   */
  execute(value: unknown): ValidationError[] {
    const errors: ValidationError[] = [];
    this.#validateObject(value, errors, undefined);
    return errors;
  }

  /**
   * Waits for the pending work, including the work it starts, and then throws the first error that it threw.
   */
  async settled(): Promise<void> {
    while (this.#pending.length > 0) await Promise.all(this.#pending.splice(0));
    if (this.#failure) throw this.#failure.reason;
  }

  #defer(work: Promise<void>): void {
    // The rejection is kept for settled, so that work nobody waits for, after a validator threw, is never unhandled.
    this.#pending.push(
      work.catch((reason: unknown) => {
        this.#failure ??= { reason };
      })
    );
  }

  /**
   * The rules of a class for the groups of this validation, or undefined when neither the class nor its ancestors
   * have rules. A class whose rules all belong to other groups is known, and has nothing to check.
   */
  #rulesOf(target: AnyClass): ValidationMetadata[] | undefined {
    const { groups, always = false, strictGroups = false } = this.#options;
    const metadatas = this.#storage.getTargetValidationMetadatas(target, always, strictGroups, groups);
    if (metadatas.length > 0 || this.#storage.getTargetValidationMetadatas(target, false, false).length > 0) {
      return metadatas;
    }
    return undefined;
  }

  #validateObject(value: unknown, errors: ValidationError[], parent: Path | undefined): void {
    const target = classOf(value);
    const metadatas = target === undefined ? undefined : this.#rulesOf(target);
    if (metadatas === undefined) {
      if (this.#options.forbidUnknownValues !== false) errors.push(this.#unknownValueError(value));
      // Without the unknown value error, the whitelist still applies: no property of such an object has rules.
      else if (this.#options.whitelist && typeof value === 'object' && value !== null) {
        this.#whitelist(value as Record<string, unknown>, NO_RULES, errors);
      }
      return;
    }

    // classOf found a class, so the value is an object.
    const object = value as Record<string, unknown>;
    const path: Path = { value: object, parent };
    const byProperty = this.#storage.groupByPropertyName(metadatas);
    if (this.#options.whitelist) this.#whitelist(object, byProperty, errors);

    for (const [propertyName, propertyMetadatas] of Object.entries(byProperty)) {
      const propertyValue = object[propertyName];
      if (
        propertyValue instanceof Promise &&
        propertyMetadatas.some(metadata => metadata.type === ValidationTypes.PROMISE_VALIDATION)
      ) {
        // validateSync cannot wait for the value, so it leaves the property out.
        if (!this.#sync) {
          this.#defer(
            propertyValue.then((resolved: unknown) => {
              this.#validateProperty(object, resolved, propertyName, propertyMetadatas, errors, path);
            })
          );
        }
      } else {
        this.#validateProperty(object, propertyValue, propertyName, propertyMetadatas, errors, path);
      }
    }
  }

  #whitelist(
    object: Record<string, unknown>,
    byProperty: Readonly<Record<string, ValidationMetadata[]>>,
    errors: ValidationError[]
  ): void {
    for (const propertyName of Object.keys(object)) {
      if (propertyName in byProperty) continue;
      if (this.#options.forbidNonWhitelisted) {
        const error = this.#propertyError(object, object[propertyName], propertyName);
        error.constraints = { [ValidationTypes.WHITELIST]: `property ${propertyName} should not exist` };
        error.children = undefined;
        errors.push(error);
      } else {
        // In strict mode delete throws for a property that cannot be deleted, so that a frozen object fails rather than
        // keeping it.
        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- the property is one that no rule names.
        delete object[propertyName];
      }
    }
  }

  #validateProperty(
    object: object,
    value: unknown,
    propertyName: string,
    metadatas: ValidationMetadata[],
    errors: ValidationError[],
    path: Path
  ): void {
    const error = this.#propertyError(object, value, propertyName);
    errors.push(error);

    // A false condition of @ValidateIf or @IsOptional skips every rule of the property.
    const conditionsHold = metadatas.every(
      metadata =>
        metadata.type !== ValidationTypes.CONDITIONAL_VALIDATION ||
        (metadata.constraints[0] as Condition)(object, value)
    );
    if (!conditionsHold) return;

    // @IsDefined applies whatever the skip options say.
    this.#validateRules(object, value, metadatas, ValidationTypes.IS_DEFINED, error);
    if (this.#skips(value)) return;
    this.#validateRules(object, value, metadatas, ValidationTypes.CUSTOM_VALIDATION, error);
    const nested = metadatas.filter(
      metadata =>
        metadata.type === ValidationTypes.NESTED_VALIDATION &&
        (!metadata.validateIf || metadata.validateIf(object, value))
    );
    this.#validateNested(object, value, nested, error, path);
  }

  #skips(value: unknown): boolean {
    const { skipUndefinedProperties, skipNullProperties, skipMissingProperties } = this.#options;
    if (value === undefined) return skipUndefinedProperties === true || skipMissingProperties === true;
    if (value === null) return skipNullProperties === true || skipMissingProperties === true;
    return false;
  }

  #validateRules(
    object: object,
    value: unknown,
    metadatas: ValidationMetadata[],
    type: ValidationTypes,
    error: ValidationError
  ): void {
    for (const metadata of metadatas) {
      if (metadata.type !== type || (metadata.validateIf && !metadata.validateIf(object, value))) continue;
      if (metadata.validator) {
        // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- an empty name gives the type too.
        this.#check(object, value, metadata, metadata.validator, metadata.name || metadata.type, metadata.async, error);
      } else if (metadata.constraintCls) {
        for (const constraint of this.#storage.getTargetValidatorConstraints(metadata.constraintCls)) {
          this.#check(
            object,
            value,
            metadata,
            constraint.target,
            // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- an empty name gives the type too.
            constraint.name || metadata.type,
            constraint.async,
            error
          );
        }
      }
    }
  }

  /**
   * Runs a validator on a value, or on each item of a collection for a rule with `each`, and records a failure under
   * the key. A constraint class is resolved through the container only here, so that the container is not asked for
   * the rules that are skipped.
   */
  #check(
    object: object,
    value: unknown,
    metadata: ValidationMetadata,
    validator: ValidatorConstraintInterface | ClassConstructor<ValidatorConstraintInterface>,
    key: string,
    async: boolean,
    error: ValidationError
  ): void {
    if ((async && this.#sync) || (this.#options.stopAtFirstError && hasConstraints(error))) return;

    const instance = typeof validator === 'function' ? getFromContainer(validator) : validator;
    const args = argumentsOf(object, value, metadata);
    let outcome: boolean | PromiseLike<boolean>;
    if (metadata.each && isCollection(value)) {
      const results = convertToArray(value).map(item => instance.validate(item, args));
      outcome = results.some(isPromise)
        ? Promise.all(results.map(result => Promise.resolve(result))).then(valid => valid.every(Boolean))
        : results.every(Boolean);
    } else {
      outcome = instance.validate(value, args);
    }

    if (!isPromise(outcome)) {
      if (!outcome) this.#fail(error, key, metadata, args, instance);
      return;
    }
    if (this.#sync) {
      // The promise is dropped: a rejection of it must not crash the process once this error is thrown.
      void Promise.resolve(outcome).catch(() => undefined);
      throw new Error(
        `The ${key} validator of ${args.targetName}.${metadata.propertyName} returned a promise in validateSync. ` +
          'Declare it with async: true, so that validateSync skips it, or use validate().'
      );
    }
    this.#defer(
      Promise.resolve(outcome).then(valid => {
        if (!valid) this.#fail(error, key, metadata, args, instance);
      })
    );
  }

  #validateNested(
    object: object,
    value: unknown,
    metadatas: ValidationMetadata[],
    error: ValidationError,
    path: Path
  ): void {
    if (metadatas.length === 0 || value === undefined) return;

    if (typeof value !== 'object' || value === null) {
      // A primitive cannot hold rules: each @ValidateNested reports it.
      for (const metadata of metadatas) {
        if (this.#options.stopAtFirstError && hasConstraints(error)) return;
        this.#fail(error, metadata.type, metadata, argumentsOf(object, value, metadata));
      }
      return;
    }

    // A value whose validation is in progress further up closes a cycle: its errors are reported there.
    if ((this.#options.stopAtFirstError && hasConstraints(error)) || isInPath(path, value)) return;

    const children = (error.children ??= []);
    if (isCollection(value)) {
      const collectionPath: Path = { value, parent: path };
      // The items of an array or a Set are named by their position, those of a Map by their key.
      const entries = value instanceof Map ? value.entries() : (Array.isArray(value) ? value : [...value]).entries();
      for (const [key, item] of entries) {
        // The error of an item points to the collection, while the messages, like the validateIf conditions that
        // admitted the rules, get the object that holds the property.
        const itemError = this.#propertyError(value, item, String(key));
        children.push(itemError);
        if (!this.#skips(item)) this.#validateNested(object, item, metadatas, itemError, collectionPath);
      }
    } else {
      this.#validateObject(value, children, path);
    }
  }

  #fail(
    error: ValidationError,
    key: string,
    metadata: ValidationMetadata,
    args: ValidationArguments,
    validator?: ValidatorConstraintInterface
  ): void {
    let message = metadata.message;
    // An empty message falls back to the default one, as a missing one does.
    if (!message && !this.#options.dismissDefaultMessages && typeof validator?.defaultMessage === 'function') {
      message = validator.defaultMessage(args);
    }
    (error.constraints ??= {})[key] = replaceMessageSpecialTokens(message ?? '', args);
    if (metadata.context) {
      const contexts = (error.contexts ??= {});
      contexts[key] = { ...(contexts[key] as object | undefined), ...(metadata.context as object) };
    }
  }

  #propertyError(object: object, value: unknown, property: string): ValidationError {
    const error = new ValidationError();
    if (this.#exposeTarget) error.target = object;
    if (this.#exposeValue) error.value = value;
    error.property = property;
    error.children = [];
    error.constraints = {};
    return error;
  }

  #unknownValueError(value: unknown): ValidationError {
    const error = new ValidationError();
    if (this.#exposeTarget && typeof value === 'object' && value !== null) error.target = value;
    error.children = [];
    error.constraints = { unknownValue: 'an unknown value was passed to the validate function' };
    return error;
  }
}
