import { getSharedData } from './shared-data.js';

// The places of the rules among the rules of their property, so that they run in the order their decorators are
// written. A decorator takes its place when its factory is called: the factories of a property are called from the top
// down, while their decorators are applied from the bottom up, and a decorator that applies others, such as NestJS's
// `applyDecorators`, applies them from the top down. The places are kept apart from the rules, which stay as the
// decorators describe them, in the data that every copy of the library shares, so that the decorators of the ESM and
// the CommonJS build take their places in one order.

/**
 * A place after every place given so far, for a decorator whose factory is being called.
 */
export function nextPlace(): number {
  return ++getSharedData().lastPlace;
}

/**
 * Gives a rule the place of the decorator that adds it.
 */
export function setPlace(rule: object, place: number): void {
  getSharedData().places.set(rule, place);
}

/**
 * Adds a rule to a list of rules, before the rules of the same property whose place comes later, and before those
 * without a place: the rules that `registerDecorator` adds when it is called, which run after the rules of the
 * decorators. A rule without a place goes last.
 */
export function insertAtPlace<T extends { readonly propertyName: string }>(rules: T[], rule: T): void {
  const { places } = getSharedData();
  const place = places.get(rule);
  const index =
    place === undefined
      ? -1
      : rules.findIndex(other => other.propertyName === rule.propertyName && (places.get(other) ?? Infinity) > place);
  if (index === -1) rules.push(rule);
  else rules.splice(index, 0, rule);
}
