import * as api from '../../src/index';
import { IsString, Validate, ValidatorConstraint, getMetadataStorage, validate } from '../../src/index';
import type { ValidatorConstraintInterface } from '../../src/index';

/** Loads another copy of the library, with modules of its own, as a second build or a second install would be. */
async function loadCopy(): Promise<typeof api> {
  let copy: typeof api | undefined;
  await jest.isolateModulesAsync(async () => {
    copy = await import('../../src/index');
  });
  if (copy === undefined) throw new Error('The copy did not load.');
  return copy;
}

// Standard decorators leave their rules on the class, and the copy of the library that looks the class up first adds
// them to the rules that every copy shares.
describe('the rules of standard decorators', () => {
  it('enter the shared rules once, whichever copy of the library reads them first', async () => {
    let checks = 0;

    @ValidatorConstraint({ name: 'isFree', async: true })
    class IsFree implements ValidatorConstraintInterface {
      validate(): Promise<boolean> {
        checks++;
        return Promise.resolve(true);
      }
    }

    class Account {
      @IsString()
      @Validate(IsFree)
      name = 'ann';
    }
    const copy = await loadCopy();

    await expect(copy.validate(new Account())).resolves.toEqual([]);
    await expect(validate(new Account())).resolves.toEqual([]);

    expect(checks).toBe(2);
    for (const storage of [getMetadataStorage(), copy.getMetadataStorage()]) {
      expect(storage.getTargetValidationMetadatas(Account, false, false)).toHaveLength(2);
    }
  });

  it('are refused when the decorator metadata of the class holds them in another shape', () => {
    const entries = Symbol.for('@kken94/class-validator.decorator-entries.v2');
    const refusal = (name: string): TypeError =>
      new TypeError(
        `The decorator metadata of ${name} holds a value under Symbol(@kken94/class-validator.decorator-entries.v2) ` +
          'that this copy of class-validator cannot read: load copies of one major version only.',
      );
    const Named = class Odd {};
    const Anonymous = (() => class {})();
    for (const cls of [Named, Anonymous]) {
      Object.defineProperty(cls, Reflect.get(Symbol, 'metadata') as symbol, { value: { [entries]: 'rules' } });
    }

    expect(() => getMetadataStorage().getTargetValidationMetadatas(Named, false, false)).toThrow(refusal('Odd'));
    expect(() => getMetadataStorage().getTargetValidationMetadatas(Anonymous, false, false)).toThrow(
      refusal('a class'),
    );
  });
});
