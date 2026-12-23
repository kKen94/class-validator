/**
 * The error of metadata of class-transformer that this version cannot read, such as that of its release 1.x. Reading it
 * as absent would leave out what its decorators say: a property that `@Exclude()` hides would show.
 */
export function unknownTransformerShape(): TypeError {
  return new TypeError(
    '@kken94/class-transformer keeps its metadata in a shape that this version of @kken94/class-validator does not ' +
      'know: use versions of the two packages released together.',
  );
}
