# Messages

How to write the text of an error, for one rule or for all of them, in the language of the user or with the labels of a
form. The errors that hold the texts are in [validation](validation.md#validation-errors).

## The message of a rule

Each decorator has a default message, and takes another one with the `message` option:

```typescript
import { Max, MinLength } from '@kken94/class-validator';

export class Post {
  @MinLength(10, {
    message: 'Title is too short. Minimal length is $constraint1 characters, but actual is $value',
  })
  title!: string;

  @Max(5, {
    message: ({ property, constraints, value }) =>
      `${property} is ${String(value)}, more than ${String(constraints[0])}`,
  })
  stars!: number;
}
```

A string message can contain these tokens:

- `$value`: the validated value, when it is a string, a number, a `bigint` or a boolean, and the token as written
  otherwise;
- `$property`: where the value is, from the object that holds the property: `title`, and for an item also its position
  or its key, as in `tags[1]` and `notes.en`. A name that is not an identifier is in double quotes, as in `"first name"`
  and `notes["a b"]`, and one longer than 100 characters is cut;
- `$property{password}`: the name of another property of the same object, `password`, written in the same way;
- `$target`: the name of the class of the validated object;
- `$constraint1`, `$constraint2`, ... `$constraintN`: the constraints of the rule, usually the arguments of the
  decorator. A `Date` prints in ISO 8601 and UTC, an empty string as `""`, and an array as its elements separated by
  commas.

With the [`propertyPath`](validation.md#names-of-the-client) option, `$property` and `$property{password}` show the
names of the client.

A function receives the `ValidationArguments`: `value`, which is the item for a rule with `each`; `constraints`;
`targetName`; `object`; `property`, the name in the class; `key`, the position or the key of an item, `undefined` for a
property; `root`, the object given to the validation; and `context`, its
[`context` option](custom-rules.md#a-context-for-the-rules). What it returns is a template as well, which can contain
the tokens. For `@EqualsProperty()`, `$constraint1` is the name of the other property, never its value.

The control characters of a message, whether they come from the template, the value or the name of a property, are
written as escapes, such as `\n` for a line break and `\u001b` for the start of an ANSI code, and so are the characters
that change the direction of text: a value or a key sent by a client cannot add lines or colors to a log. The `property`
of an error keeps the name as it is.

`@MinDate` and `@MaxDate` take a date or a function that returns one. Their default messages show the date the function
returns; in a string message, `$constraint1` prints the source of the function, so give a function message instead.

## Messages for every rule

The `messages` option gives the message of every failure whose decorator gives none. It receives the failure, with its
`rule` key, its default message and the usual arguments, and returns a template, or `undefined` for the default:

```typescript
import { validate } from '@kken94/class-validator';

const italian: Record<string, string> = { isEmail: '$property deve essere un indirizzo email' };

export async function validateInItalian(user: object) {
  return validate(user, { messages: ({ rule }) => italian[rule] });
}
```

The function runs when a failure is recorded, so it can read the language of the current request from the
[`context`](custom-rules.md#a-context-for-the-rules) of the validation. It also names the failures that the validation
reports itself: `whitelistValidation`, `unknownValue`, `nestedValidation`, `isArray` and `isObject` for a value that is
not the collection that a rule with `each` needs, and the rules of [`@ValidateObject()`](conditions.md#object-rules).
What it throws rejects the validation. The keys of `constraints` are the same rule names, which lets a client translate
the errors itself instead. `dismissDefaultMessages` leaves empty only the messages that neither the decorator nor
`messages` gives.

The default message is a template too, so the function can show the labels of a form in place of the names:

```typescript
import { validate } from '@kken94/class-validator';

const labels = new Map([
  ['email', 'Email address'],
  ['password', 'Password'],
  ['passwordConfirmation', 'Confirm password'],
]);

export async function validateForm(form: object) {
  return validate(form, {
    messages: ({ property, defaultMessage }) =>
      defaultMessage.replaceAll(
        /\$property(?:\{([^}]*)\})?/g,
        (token, other: string = property) => labels.get(other) ?? token,
      ),
  });
}
// 'Email address must be an email', and with @EqualsProperty('password') 'Confirm password must match Password'
```

The expression finds both tokens that name a property, `$property` and `$property{password}`. The label of a list takes
the place of `tags[1]` whole: the `key` that the function receives has the position. The labels are in a `Map` because
the client chooses the names of the unknown properties: an object literal would find a function under `constructor`.
