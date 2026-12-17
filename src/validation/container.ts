import type { ClassConstructor } from '../interfaces/class-constructor.type.js';
import { getGlobalSlot } from '../utils/global-slot.util.js';

/**
 * A dependency injection container, such as TypeDI's `Container` or the application context of NestJS. It creates
 * the constraint classes of `@Validate` and `registerDecorator`, so that they can receive services.
 */
export interface IocContainer {
  /**
   * The instance of a constraint class. When the container returns undefined or null, the library creates the
   * instance itself.
   */
  get<T>(cls: ClassConstructor<T>): T | undefined;
}

/**
 * Options of `useContainer`.
 */
export interface UseContainerOptions {
  /**
   * When the container throws instead of returning an instance, the library creates the instance itself instead of
   * failing the validation. Some containers throw for the classes they were not given: the application context of
   * NestJS throws for classes that are not providers, and TypeDI throws for classes without `@Service`.
   */
  fallbackOnErrors?: boolean;
}

/**
 * The container state lives on the global object, next to the rules, so that a container set through one build of this
 * major version, ESM or CommonJS, is used by the validations of the other. It is plain data, which each copy reads with
 * code of its own; within 1.x its shape only gains fields, as the rules do.
 */
interface ContainerState {
  container: IocContainer | undefined;
  options: UseContainerOptions;
  /** The instances the library created itself, one per class. */
  readonly instances: Map<ClassConstructor<unknown>, unknown>;
}

const CONTAINER_KEY = Symbol.for('@kken94/class-validator.container.v1');

/** Tells a container state, which another copy of the library may have created. */
function isContainerState(value: unknown): value is ContainerState {
  if (typeof value !== 'object' || value === null) return false;
  const container: unknown = Reflect.get(value, 'container');
  const options: unknown = Reflect.get(value, 'options');
  // A container may be a class with a static get, such as the Container of TypeDI.
  return (
    (container === undefined ||
      typeof container === 'function' ||
      (typeof container === 'object' && container !== null)) &&
    typeof options === 'object' &&
    options !== null &&
    Reflect.get(value, 'instances') instanceof Map
  );
}

function getContainerState(): ContainerState {
  return getGlobalSlot(
    CONTAINER_KEY,
    value => (isContainerState(value) ? value : undefined),
    (): ContainerState => ({ container: undefined, options: {}, instances: new Map() }),
  );
}

/**
 * Sets the container that creates the constraint classes. `useContainer(undefined)` goes back to the instances the
 * library creates itself.
 */
export function useContainer(container: IocContainer | undefined, options: UseContainerOptions = {}): void {
  const state = getContainerState();
  state.container = container ?? undefined;
  state.options = { ...options };
}

/**
 * The instance of a constraint class: the container's, else one the library creates and keeps.
 */
export function getFromContainer<T>(cls: ClassConstructor<T>): T {
  const state = getContainerState();
  if (state.container) {
    try {
      const instance = state.container.get(cls);
      if (instance !== undefined && instance !== null) return instance;
    } catch (error) {
      if (state.options.fallbackOnErrors !== true) throw error;
    }
  }
  let instance = state.instances.get(cls) as T | undefined;
  if (instance === undefined) {
    instance = new cls();
    state.instances.set(cls, instance);
  }
  return instance;
}
