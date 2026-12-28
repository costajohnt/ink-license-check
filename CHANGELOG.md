# Changelog

All notable changes to this project are documented here. The format is loosely
based on [Keep a Changelog](https://keepachangelog.com/).

## [2.0.0](https://github.com/costajohnt/ink-license-check/compare/v1.1.5...v2.0.0) (2026-12-28)


### ⚠ BREAKING CHANGES

* packages without Ink have the status none instead of pass in the JSON output, and Node.js 20 or later is required.

### Bug Fixes

* close the remaining low-severity audit items ([#19](https://github.com/costajohnt/ink-license-check/issues/19)) ([9c375ad](https://github.com/costajohnt/ink-license-check/commit/9c375ada24c409f16ede9c46c5b6e24369f6640a))

## [1.1.5](https://github.com/costajohnt/ink-license-check/compare/v1.1.4...v1.1.5) (2026-12-27)


### Bug Fixes

* keep hostile packages from hanging the tool or altering its output ([#17](https://github.com/costajohnt/ink-license-check/issues/17)) ([67e4939](https://github.com/costajohnt/ink-license-check/commit/67e49391776bb0800735da15167c16b61b1aee6c))

## [1.1.4](https://github.com/costajohnt/ink-license-check/compare/v1.1.3...v1.1.4) (2026-12-27)


### Bug Fixes

* detect Ink in minified bundles and stop counting links as attribution ([#15](https://github.com/costajohnt/ink-license-check/issues/15)) ([9067758](https://github.com/costajohnt/ink-license-check/commit/906775843b918764c9c9b801485a94e910344c46))

## [1.1.3](https://github.com/costajohnt/ink-license-check/compare/v1.1.2...v1.1.3) (2026-12-27)


### Bug Fixes

* **deps:** patch dev dependency advisories ([#11](https://github.com/costajohnt/ink-license-check/issues/11)) ([44fc74a](https://github.com/costajohnt/ink-license-check/commit/44fc74aea08d6866d15be3ede97f10681af197fd))

## [1.1.2](https://github.com/costajohnt/ink-license-check/compare/v1.1.1...v1.1.2) (2026-10-10)


### Bug Fixes

* check name@version arguments and exit 2 for packages not found on npm ([#10](https://github.com/costajohnt/ink-license-check/issues/10)) ([7fb75ce](https://github.com/costajohnt/ink-license-check/commit/7fb75ce1b23129b49aae0b7eb0708b28107d85cc)), closes [#9](https://github.com/costajohnt/ink-license-check/issues/9)
* keep packages with failed download lookups under --min-downloads and exit 2 ([#7](https://github.com/costajohnt/ink-license-check/issues/7)) ([b9a0a77](https://github.com/costajohnt/ink-license-check/commit/b9a0a77bb825b65d2fa1f918966c8fdfc9acd011)), closes [#6](https://github.com/costajohnt/ink-license-check/issues/6)

## [1.1.1](https://github.com/costajohnt/ink-license-check/compare/v1.1.0...v1.1.1) (2026-07-25)


### Bug Fixes

* definition-scan module-map bundles, document minification gap, add release pipeline ([af9e97b](https://github.com/costajohnt/ink-license-check/commit/af9e97b441a25f5bc17a9a34bd78d3f3f969eaf5))

## 1.1.0

Corrects the core "violation" definition, which produced false positives that
flagged real, compliant packages. This is a semantic change to what the tool
reports.

### Changed

- **Dependency declarations and imports are no longer flagged.** A package that
  merely lists `ink`/`ink-*`/`@inkjs/*`/`pastel` in its dependencies — or
  references Ink with a live `import`/`require "ink"` — distributes no Ink source
  in its own tarball (npm resolves the dependency at install time). These now
  report a distinct `n/a` (not bundled) status instead of `FAIL`.
  `devDependencies` and `peerDependencies` are dropped from detection entirely,
  since neither is shipped.
- **Bundling is detected from hook DEFINITIONS, not usage.** Only packages that
  actually bundle/vendor Ink's source can be a violation, and that is now
  detected by finding Ink's hooks in definition form (e.g. `function useInput(`).
  An ordinary Ink CLI that imports and calls `useInput`/`useApp` defines nothing,
  so it is no longer misclassified as a bundler and can never FAIL on that basis.
- **Full-file attribution scan.** Attribution is now searched across the entire
  contents of each file, not just the top header. This finds end-of-file legal
  comments produced by esbuild's default `--legal-comments=eof` and by webpack
  license plugins (e.g. `@shopify/cli`), which the header-only scan missed.
- **Attribution requires Vadym Demedes; Sindre Sorhus is informational.** Vadym
  (Vadim) Demedes is named in every version of Ink's LICENSE; Sindre Sorhus was
  added only in Ink 7.x (2.x-6.x name Vadym alone). Requiring both would falsely
  flag a package that correctly vendors, say, ink@4. So a pass requires only the
  always-present holder; a missing Sindre is surfaced as a note. The direction of
  error is always false-negative (a miss), never a false accusation.
- **PAX tarball support.** Long file paths stored in PAX extended headers
  (`x`/`g` `path=` records) are now resolved instead of being silently truncated
  to 100 chars (which could drop a `.js` extension and hide a file from both
  scans).

### Added

- Concurrency cap (8) on tarball fetches so a large package list no longer opens
  every registry connection at once.
- GitHub Actions CI running the test suite and linter on Node 20 and 22.
- `xo` linter with a `lint` script.

### Removed

- The committed `report.md`, which named real orgs as violators based on the
  false positives fixed here.

## 1.0.0

- Initial release: download npm tarballs and check for missing Ink MIT
  attribution.
