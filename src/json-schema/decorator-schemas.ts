/* Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { AnyClass } from '../interfaces/class-constructor.type.js';
import { ownEntries } from './decorators/json-schema.decorator.js';
import type { OwnSchemas } from './interfaces/decorator-schemas.interface.js';
import type { DecoratorSchema } from './interfaces/json-schema.interface.js';

/**
 * The schemas of `@JSONSchema` for a class: its own class schemas, and for each property the schemas of the nearest
 * class in its hierarchy that has some. One instance serves one generation, which reads each class once.
 */
export class DecoratorSchemas {
  readonly #cache = new Map<AnyClass, OwnSchemas>();

  /**
   * The names of the properties that have schemas of `@JSONSchema()` on the class or on its ancestors, those of the
   * class first.
   */
  propertyNames(target: AnyClass): string[] {
    const names = new Set<string>();
    for (
      let current: unknown = target;
      typeof current === 'function' && current !== Function.prototype;
      current = Object.getPrototypeOf(current)
    ) {
      for (const name of this.#own(current as AnyClass).propertySchemas.keys()) names.add(name);
    }
    return [...names];
  }

  #own(target: AnyClass): OwnSchemas {
    let own = this.#cache.get(target);
    if (own === undefined) {
      own = { classSchemas: [], propertySchemas: new Map() };
      for (const { propertyName, schema } of ownEntries(target)) {
        if (propertyName === undefined) own.classSchemas.push(schema);
        else own.propertySchemas.set(propertyName, [...(own.propertySchemas.get(propertyName) ?? []), schema]);
      }
      this.#cache.set(target, own);
    }
    return own;
  }

  /**
   * The schemas of `@JSONSchema()` on the class itself, in the order its decorators ran. Those of its ancestors never
   * apply to it.
   */
  classSchemas(target: AnyClass): readonly DecoratorSchema[] {
    return this.#own(target).classSchemas;
  }

  /**
   * The schemas of `@JSONSchema()` on a property, in the order its decorators ran, from the class itself, else from its
   * nearest ancestor that has some for the property: a subclass replaces them, never adds to them.
   */
  propertySchemas(target: AnyClass, propertyName: string): readonly DecoratorSchema[] {
    for (
      let current: unknown = target;
      typeof current === 'function' && current !== Function.prototype;
      current = Object.getPrototypeOf(current)
    ) {
      const schemas = this.#own(current as AnyClass).propertySchemas.get(propertyName);
      if (schemas) return schemas;
    }
    return [];
  }
}
