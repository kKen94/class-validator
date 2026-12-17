// The release that the benchmark compares with: fetched from npm into a temporary folder when the benchmark runs, and
// loaded from there, never installed into the project.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** The release to compare with while the package has no earlier release on npm: the last one of class-validator. */
const FIRST_COMPARISON = 'class-validator@0.15.1';

/**
 * The numbers of a version of the form major.minor.patch, or undefined for any other version, such as a prerelease.
 *
 * @param {string} version - The version.
 * @returns {number[] | undefined} The major, minor and patch numbers.
 */
function releaseNumbers(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return match ? match.slice(1).map(Number) : undefined;
}

/**
 * Tells whether a version comes before another, both of the form major.minor.patch.
 *
 * @param {number[]} numbers - The numbers of the version.
 * @param {number[]} others - The numbers of the other version.
 */
function isBefore(numbers, others) {
  const index = numbers.findIndex((number, position) => number !== others[position]);
  return index !== -1 && (numbers[index] ?? 0) < (others[index] ?? 0);
}

/**
 * The newest release of a package before the given version, as npm lists it, or FIRST_COMPARISON when the package has
 * none: it is not published yet, or every release of it is newer.
 *
 * @param {string} name - The name of the package.
 * @param {string} version - The version of the package in this project.
 * @returns {string} The release, as an npm spec such as `@kken94/class-validator@1.0.0`.
 */
export function previousRelease(name, version) {
  /** @type {string} */
  let listed;
  try {
    listed = execFileSync('npm', ['view', name, 'versions', '--json'], { encoding: 'utf8', stdio: 'pipe' });
  } catch (error) {
    // npm answers E404 for a package that is not published; any other failure, such as no network, stops the run.
    const output = /** @type {{ stdout?: unknown }} */ (error).stdout;
    if (typeof output === 'string' && output.includes('E404')) return FIRST_COMPARISON;
    throw error;
  }
  const current = releaseNumbers(version) ?? [Infinity];
  /** @type {string[]} */
  const versions = [JSON.parse(listed)].flat();
  const earlier = versions.filter(other => {
    const numbers = releaseNumbers(other);
    return numbers !== undefined && isBefore(numbers, current);
  });
  const newest = earlier.reduce(
    (best, other) => (isBefore(releaseNumbers(best) ?? [], releaseNumbers(other) ?? []) ? other : best),
    earlier[0] ?? '',
  );
  return newest === '' ? FIRST_COMPARISON : `${name}@${newest}`;
}

/**
 * Installs a release, with its dependencies, into a new temporary folder, which goes when the process ends, without
 * running any of their scripts, and loads its CommonJS entry.
 *
 * @param {string} spec - The release, as a spec that npm install accepts, such as `class-validator@0.15.1` or the path
 *   of a tarball that npm pack wrote.
 * @returns {unknown} The exports of the release.
 */
export function loadRelease(spec) {
  const folder = mkdtempSync(join(tmpdir(), 'class-validator-bench-'));
  process.on('exit', () => rmSync(folder, { recursive: true, force: true }));
  execFileSync(
    'npm',
    ['install', spec, '--prefix', folder, '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock'],
    { stdio: 'pipe' },
  );
  // npm install records the release in the package.json it writes into the folder, by the name of the package.
  /** @type {{ dependencies?: Record<string, string> }} */
  const manifest = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'));
  const [name] = Object.keys(manifest.dependencies ?? {});
  if (name === undefined) throw new Error(`npm install did not install ${spec}.`);
  return createRequire(join(folder, 'package.json'))(name);
}
