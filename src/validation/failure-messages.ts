import type { ValidationArguments } from '../interfaces/validation-arguments.interface.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import { type MessageNames, replaceMessageSpecialTokens } from '../utils/validation.util.js';

/** The default messages of the failures that the validation reports itself, as templates. */
export const DEFAULT_MESSAGES = {
  whitelistValidation: 'property $property should not exist',
  unknownValue: 'an unknown value was passed to the validate function',
  nestedValidation: '$property must be an object',
  isArray: '$property must be an array',
  isObject: '$property must be an object',
} as const;

/**
 * The message of a failure, with its tokens replaced: the message of its decorator, else the template that the
 * `messages` option returns, else its default message, unless the `dismissDefaultMessages` option drops it. A message
 * of the decorator that is empty, or a function that returns an empty one, gives way as a missing one does.
 *
 * @param rule - The key of the failure in `constraints`.
 * @param metadata - The rule that failed; undefined for the failures that the validation reports itself.
 * @param names - The names that the message shows.
 * @param defaultMessage - Gives the default message of the rule, which is read only when it is needed.
 */
export function failureMessage(
  options: ValidatorOptions,
  rule: string,
  metadata: ValidationMetadata | undefined,
  args: ValidationArguments,
  names: MessageNames,
  defaultMessage: () => string,
): string {
  const textOf = (template: string): string => replaceMessageSpecialTokens(template, args, names);

  const own = metadata?.message;
  const ownTemplate = typeof own === 'function' ? own(args) : own;
  if (ownTemplate) return textOf(ownTemplate);

  const { messages, dismissDefaultMessages = false } = options;
  if (messages === undefined) return dismissDefaultMessages ? '' : textOf(defaultMessage());
  const fallback = defaultMessage();
  const template: unknown = messages({ ...args, rule, defaultMessage: fallback });
  // Undefined, or anything else that is not a template, gives the default message.
  if (typeof template === 'string') return textOf(template);
  return dismissDefaultMessages ? '' : textOf(fallback);
}
