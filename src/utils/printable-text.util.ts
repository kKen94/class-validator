/**
 * The characters that could forge what a log or a terminal shows: the control characters, among them the line breaks
 * and the escape that starts ANSI codes, the line and paragraph separators, and the bidirectional formatting
 * characters, which reorder the text around them: the marks (U+061C, U+200E, U+200F), the embeddings and overrides
 * (U+202A to U+202E) and the isolates (U+2066 to U+2069).
 */
// eslint-disable-next-line no-control-regex -- the pattern finds the control characters that it escapes.
const UNPRINTABLE = /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069]/gu;

const SHORT_ESCAPES: Readonly<Record<string, string>> = { '\n': '\\n', '\r': '\\r', '\t': '\\t' };

/** A name that needs no quotes: an identifier of JavaScript. */
const IDENTIFIER = /^[\p{ID_Start}$_][\p{ID_Continue}$\u200c\u200d]*$/u;

/**
 * Writes the control characters of a text as escapes, such as `\n` and `\u001b`, so that a value from the input
 * cannot start a line or change colors where the text is printed.
 */
export function escapeControlCharacters(text: string): string {
  return text.replace(
    UNPRINTABLE,
    character => SHORT_ESCAPES[character] ?? `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

/**
 * How many characters of a name are printed. The input chooses the keys of a record and of an unknown property, and the
 * messages of all the items below a key repeat it: whole, one key of 100 kB over 1,000 wrong items would make a request
 * of 102 kB get an answer of 100 MB.
 */
const MAX_NAME_LENGTH = 100;

/**
 * A property name as messages print it: as it is when it is an identifier, and otherwise quoted as a JSON string, with
 * its control characters escaped, so that a name from the input, such as the key of an unknown property, reads as one
 * name. A long name is cut, and ends with `...`.
 */
export function quoteName(name: string): string {
  const shown = name.length > MAX_NAME_LENGTH ? `${name.slice(0, MAX_NAME_LENGTH)}...` : name;
  return IDENTIFIER.test(shown) ? shown : escapeControlCharacters(JSON.stringify(shown));
}

/**
 * The text of a place inside another one, such as `tags[1]`, `notes.en` or `notes["a b"]`: a position in brackets, an
 * identifier after a dot, and any other key quoted in brackets.
 *
 * @param container - The text of the place that holds it.
 * @param key - Its position, as a number, or its key.
 */
export function placeInside(container: string, key: unknown): string {
  if (typeof key === 'number') return `${container}[${String(key)}]`;
  const name = quoteName(String(key));
  return name.startsWith('"') ? `${container}[${name}]` : `${container}.${name}`;
}
