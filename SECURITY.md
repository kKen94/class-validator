# Security policy

## Supported versions

Security fixes go into the latest release of `@kken94/class-validator`. The original package, `class-validator` on npm,
is a separate project: report its vulnerabilities to
[typestack/class-validator](https://github.com/typestack/class-validator). The JSON Schema generation of
`@kken94/class-validator/json-schema` derives from class-validator-jsonschema, but this repository maintains it: report
its vulnerabilities here.

## Reporting a vulnerability

Do not open a public issue. Report the vulnerability privately on GitHub: open the
[Security tab](https://github.com/kKen94/class-validator/security) of the repository and choose **Report a
vulnerability**.

Include the affected version, a description of the problem and, if you can, a minimal reproduction. The fix is released
together with a GitHub security advisory that credits the reporter, unless they prefer otherwise.

The checks of strings, such as `isEmail` and `isURL`, are those of
[validator.js](https://github.com/validatorjs/validator.js), and `isPhoneNumber` reads the numbers with
[libphonenumber-js](https://gitlab.com/catamphetamine/libphonenumber-js). A vulnerability in their code belongs to them:
report it to their project. When you are not sure where the problem lies, report it here.

## Verifying a release

Every release is built from this repository on GitHub Actions and published on npm with provenance. The maintainer
approved 1.0.0 on npm with two-factor authentication; the later releases are published from a tag that the maintainer
signed with an SSH key of their GitHub account, and the release workflow refuses any other tag.

- In a project that installs the package, `npm audit signatures` checks the registry signatures and the provenance
  attestations of the installed packages.
- `npm view @kken94/class-validator@<version> dist.attestations` shows the attestations of a version.
- Each [GitHub release](https://github.com/kKen94/class-validator/releases) carries the published tarball, its software
  bill of materials (SBOM) in CycloneDX format, which lists the production dependencies, and the SHA-256 checksums of
  both in `SHA256SUMS`.
