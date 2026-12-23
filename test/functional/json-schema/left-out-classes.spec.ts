import { IsString, validateSync } from '../../../src';
import { validationMetadatasToSchemas } from '../../../src/json-schema';
import { PartialType, PickType } from '../../../src/mapped-types';

// The storage holds the classes of this file only: the generation without the classes option describes all of them.

class User {
  @IsString() name: unknown;
}

class UserPatch extends PartialType(User) {}
class UserName extends PickType(User, ['name']) {}

const described = (): string[] => Object.keys(validationMetadatasToSchemas());

it('the generation without the classes option leaves out the subclasses without rules, and the unused classes', () => {
  validateSync(new User());
  expect(described()).toEqual(['User']);

  validateSync(new UserPatch());
  expect(described()).toEqual(['User', 'PartialUser']);

  expect(Object.keys(validationMetadatasToSchemas({ classes: [UserPatch, UserName] }))).toEqual([
    'UserPatch',
    'UserName',
  ]);
});
