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
 * A property name as messages print it: as it is when it is an identifier, and otherwise quoted as a JSON string, with
 * its control characters escaped, so that a name from the input, such as the key of an unknown property, reads as one
 * name.
 */
export function quoteName(name: string): string {
  return IDENTIFIER.test(name) ? name : escapeControlCharacters(JSON.stringify(name));
}

/**
 * Whether a property name is an identifier, which a path writes after a dot.
 */
export function isIdentifier(name: string): boolean {
  return IDENTIFIER.test(name);
}
