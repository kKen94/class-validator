/**
 * The halves of surrogate pairs without the other half, which a string of JavaScript can hold, as `"\ud800"` in JSON does.
 * UTF-8 has no bytes for them, and `encodeURI`, which validator.js counts the bytes with, throws a URIError.
 */
const LONE_SURROGATES = /\p{Surrogate}/gu;

/**
 * The string with U+FFFD in the place of each half of a surrogate pair, as UTF-8 encoders write it: the
 * `toWellFormed()` of ES2024, which some of the supported platforms lack.
 */
export function toWellFormed(text: string): string {
  return text.replace(LONE_SURROGATES, '\ufffd');
}
