import { IsEnum, IsInstance, Validate } from '../../../src';
import { IsFreeName, Member, Role } from './member';

/**
 * What the decorators of this file see of the other one. The two import each other, and a test imports member.ts first,
 * so this file runs before the classes and the enum of that one exist.
 */
export const seenByTeam: readonly unknown[] = [IsFreeName, Member, Role];

export class Team {
  @Validate(() => IsFreeName)
  name: unknown;

  @IsInstance(() => Member)
  leader: unknown;

  @IsEnum(() => Role, { each: true })
  roles: unknown;
}
