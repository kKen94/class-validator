import { IsInstance, IsOptional, ValidatorConstraint } from '../../../src';
import type { ValidatorConstraintInterface } from '../../../src';
import { Team } from './team';

export enum Role {
  Admin = 'admin',
  User = 'user',
}

@ValidatorConstraint({ name: 'isFreeName' })
export class IsFreeName implements ValidatorConstraintInterface {
  validate(name: unknown): boolean {
    return name !== 'taken';
  }

  defaultMessage(): string {
    return '$property $value is not free';
  }
}

export class Member {
  @IsOptional()
  @IsInstance(() => Team)
  team: unknown;
}
