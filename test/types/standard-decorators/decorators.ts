// The decorators with the standard decorators of TypeScript 5.2 and later, which refuse a method at compile time, and
// may decorate both the getter and the setter of a property. experimentalDecorators refuses a method when the class is
// defined instead.
import { IsInstance, IsInt, IsString, ValidateObject } from '../../../src/index.js';
import { JSONSchema } from '../../../src/json-schema/index.js';

class Profile {
  name = '';

  @IsString()
  @JSONSchema({ readOnly: true })
  get label(): string {
    return this.name;
  }

  @IsString()
  @JSONSchema({ writeOnly: true })
  set label(value: string) {
    this.name = value;
  }

  // @ts-expect-error: a method has no value to validate.
  @IsString()
  greet(): string {
    return this.name;
  }

  // @ts-expect-error: a method has no value to describe.
  @JSONSchema({ title: 'Method' })
  run(): void {}
}

void Profile;

// The decorators of classes take those whose constructor is private or protected too.
@ValidateObject({ validate: () => true })
@JSONSchema({ title: 'Coin' })
class Coin {
  @IsInt()
  readonly cents: number;

  private constructor(cents: number) {
    this.cents = cents;
  }

  static of(cents: number): Coin {
    return new Coin(cents);
  }
}

@ValidateObject({ validate: () => true })
@JSONSchema({ title: 'Payment' })
abstract class Payment {
  @IsInstance(Coin)
  amount: Coin;

  protected constructor(amount: Coin) {
    this.amount = amount;
  }
}
void [Coin, Payment];
