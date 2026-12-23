/**
 * Throws unless validator.js knows the locale or the country that a decorator was given. validator.js throws for one
 * that it does not know, but only once a string arrives: here the class is being defined.
 *
 * @param check - The check of the decorator on some string, with that locale.
 */
export function checkLocale(decorator: string, locale: unknown, check: () => boolean): void {
  try {
    check();
  } catch {
    const given = typeof locale === 'string' ? `'${locale}'` : String(locale);
    throw new TypeError(`${decorator} takes a locale or a country that validator.js knows, not ${given}.`);
  }
}
