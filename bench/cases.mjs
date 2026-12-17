// The cases that the benchmark measures: validate and validateSync on shapes that applications use, with the decorators
// applied as experimentalDecorators applies them, so that every release of class-validator runs them.

/** @typedef {typeof import('@kken94/class-validator')} Library */

/**
 * Defines the classes of the cases with the decorators of one build: a user with a dozen rules, an optional and a
 * nested property, and an order whose lines are validated one by one.
 *
 * @param {Library} library - The build whose decorators to apply.
 */
function defineClasses(library) {
  const { IsBoolean, IsEmail, IsIn, IsInt, IsOptional, IsPositive, IsString, Length, Max, Min, ValidateNested } =
    library;
  class Address {
    street = 'Rudaki 1';
    city = 'Dushanbe';
    zip = '734000';
  }
  IsString()(Address.prototype, 'street');
  IsString()(Address.prototype, 'city');
  Length(4, 10)(Address.prototype, 'zip');
  class User {
    firstName = 'Umed';
    lastName = 'Khudoiberdiev';
    email = 'umed@example.com';
    age = 30;
    role = 'admin';
    active = true;
    /** @type {string | undefined} */
    nickname = undefined;
    address = new Address();
  }
  for (const name of ['firstName', 'lastName']) {
    IsString()(User.prototype, name);
    Length(1, 50)(User.prototype, name);
  }
  IsEmail()(User.prototype, 'email');
  IsInt()(User.prototype, 'age');
  Min(18)(User.prototype, 'age');
  Max(120)(User.prototype, 'age');
  IsIn(['admin', 'editor', 'viewer'])(User.prototype, 'role');
  IsBoolean()(User.prototype, 'active');
  IsOptional()(User.prototype, 'nickname');
  IsString()(User.prototype, 'nickname');
  ValidateNested()(User.prototype, 'address');
  class Line {
    product = 'Tea';
    quantity = 2;
    price = 3.5;
  }
  IsString()(Line.prototype, 'product');
  IsInt()(Line.prototype, 'quantity');
  IsPositive()(Line.prototype, 'quantity');
  IsPositive()(Line.prototype, 'price');
  class Order {
    lines = Array.from({ length: 50 }, () => new Line());
  }
  ValidateNested({ each: true })(Order.prototype, 'lines');
  return { User, Order };
}

/**
 * The cases to measure with one build, each a function that runs one validation.
 *
 * @param {Library} library - The build to measure.
 * @returns {Map<string, () => unknown>} The cases, by name.
 */
export function casesOf(library) {
  const { validate, validateSync } = library;
  const { User, Order } = defineClasses(library);
  const user = new User();
  const invalid = Object.assign(new User(), { firstName: '', email: 'umed', age: 7.5, role: 'owner', active: 'yes' });
  const extra = Object.assign(new User(), { admin: true });
  const order = new Order();
  /** @type {[string, () => unknown][]} */
  const cases = [
    ['validateSync, a valid user', () => validateSync(user)],
    ['validateSync, a user with 6 errors', () => validateSync(invalid)],
    ['validateSync, an order of 50 lines', () => validateSync(order)],
    ['validateSync, whitelist', () => validateSync(extra, { whitelist: true, forbidNonWhitelisted: true })],
    ['validate, a valid user', () => validate(user)],
    ['validate, an order of 50 lines', () => validate(order)],
  ];
  return new Map(cases);
}
