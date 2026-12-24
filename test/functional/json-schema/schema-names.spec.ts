import { IsInt, IsString, ValidateNested, validateSync } from '../../../src';
import type { AnyClass, ClassConstructor } from '../../../src';
import { validationMetadatasToSchemas } from '../../../src/json-schema';

// The storage holds the classes of this file only: the generation without the classes option describes all of them.

/** A helper that makes a class of its own for each item class, and names all of them alike. */
function Paginated(item: AnyClass): ClassConstructor<object> {
  class Page {
    static readonly item = item;
    @ValidateNested({ each: true }) items: unknown[];
    @IsInt() total: number;
  }
  Reflect.defineProperty(Page, 'name', { value: 'Page' });
  return Page;
}

class User {
  @IsString() name: string;
}

class Order {
  @IsInt() total: number;
}

describe('the names of the schemas', () => {
  it('are those of the classes where the field of schemaNameField is empty', () => {
    class Post {
      static schemaName = '';
      @IsInt() id: number;
    }

    expect(Object.keys(validationMetadatasToSchemas({ classes: [Post], schemaNameField: 'schemaName' }))).toEqual([
      'Post',
    ]);
  });

  it('suggests the classes option when the classes of a helper share a name', () => {
    const pages = [Paginated(User), Paginated(Order)];
    // With standard decorators, the storage knows a class once a validation or a generation has looked it up.
    for (const page of pages) validateSync(new page());

    expect(() => validationMetadatasToSchemas()).toThrow(
      new TypeError(
        'Two classes are named Page, and the name of a schema must be unique: rename one of them, or give it a static ' +
          'property with another name and pass that property as the schemaNameField option, or pass the classes to ' +
          'describe in the classes option.',
      ),
    );
    expect(Object.keys(validationMetadatasToSchemas({ classes: [User, Order] }))).toEqual(['User', 'Order']);
  });
});
