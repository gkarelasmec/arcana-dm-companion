# Vue migration status

Handoff between sessions. The plan is [VUE_MIGRATION_PLAN.md](VUE_MIGRATION_PLAN.md); the rules are in
[CLAUDE.md](../../CLAUDE.md). Paths here are relative to `ARCANA_Desktop_v0.0.16/` unless they start with the
repository root.

## Current position

- **Step:** 0 (Safety net), pull request 2 of 4.
- **Repository:** `gkarelasmec/arcana-dm-companion`, local remote name `gkarelasmec`.
- **Integration branch:** `migration/vue-vuetify`, at `291087d` (merge of pull request #4).
- **Work branch:** `migration/step-0-lint`.
- **`main` check:** still `1a49ce3` on November 29, 2026, the commit the plan reflects.

## Approved step 0 plan

Approved on November 29, 2026. Each branch starts from `migration/vue-vuetify`. Each pull request is merged before the
next one starts, and each updates this file.

| PR | Branch                     | Work                                                                                        | State       |
|----|----------------------------|---------------------------------------------------------------------------------------------|-------------|
| 1  | `migration/step-0-ci`      | Migration docs, this file, CI for check, test and build on Linux and Windows                | Merged, #4  |
| 2  | `migration/step-0-lint`    | ESLint (old engine skipped) and Prettier (new files only), added to CI                      | Open, #5    |
| 3  | `migration/step-0-smoke`   | Vitest, Vue Test Utils, Playwright smoke tests, one isolated Electron launch                | Not started |
| 4  | `migration/step-0-backups` | Made-up sample backups; import, export and reload tests; behavior record and known failures | Not started |

Decisions:

- Pull requests are opened by the repository owner from links; `gh` isn't available in the work environment.
- Ask before the first push in each session.
- Downloading the Chromium build pinned by Playwright from its CDN is approved.
- Automated checks run locally on Windows and in CI.
- The repository owner does the manual Windows checks.
- Old-format sample backups will be made with made-up data from the reference HTML app and from commit `aa42808`.
- The Electron smoke test must use the isolated mode in `desktop/main.cjs` (`ARCANA_STAB_ISOLATED`,
  `ARCANA_STAB_DIAGNOSTICS`, `ARCANA_STAB_PROFILE_ID`) so it never opens a real ARCANA profile.
- Existing code that fails lint is recorded, not edited. Existing code isn't reformatted.
- From `big-bang-migration-BOOOM` (`61ccffe`), reuse test flows and made-up seed data, rewritten for Playwright. Don't
  copy its custom browser client or saved comparison results.

### Approved packages

The ESLint and Prettier rows were installed in pull request 2 at these exact versions. The others aren't installed yet;
confirm compatibility when installing, and lock exact versions.

| Package                                        | Why                                                                          | Alternatives considered                |
|------------------------------------------------|------------------------------------------------------------------------------|----------------------------------------|
| `vitest` 4.1.12                                | Tests that share the Vite setup; version 5 drops Node 20, still in `engines` | `node:test`, Jest, Vitest 5            |
| `@vue/test-utils` 2.6.0                        | Mounts Vue components                                                        | Testing Library                        |
| `jsdom` 28.1.0                                 | Page environment covering the `engines` range; 31 excludes Node 24.14.0      | `happy-dom`, newer `jsdom`             |
| `@playwright/test` 1.65.1                      | Browser and Electron smoke tests                                             | The `big-bang` browser client, Cypress |
| `eslint` 10.16.0, `@eslint/js` 10.0.1          | Catches errors; excludes only Node 22.12.x from `engines`                    | ESLint 9, Biome                        |
| `eslint-plugin-vue` 10.12.1, `globals` 17.14.0 | Vue rules; browser and Node globals                                          | Hand-written settings                  |
| `prettier` 3.10.1                              | Formats new files; must accept Windows line endings                          | ESLint style rules                     |

`eslint-plugin-vue` also requires `vue-eslint-parser` as a peer dependency. npm installed 10.4.2 (MIT) and the lockfile
pins it; it isn't a direct dependency. This plugin can't run without it. `eslint-config-prettier` isn't needed because
only the plugin's `essential` rules are on, and they don't cover formatting.

## Done

Pull request 1 (merged):

- Added `CLAUDE.md` (repository root) and the migration plan, unchanged.
- Added `.github/workflows/ci.yml` (repository root), running on `ubuntu-latest` and `windows-latest` with Node 24, for
  every pull request and for pushes to `migration/vue-vuetify`.
- Created this file.

Pull request 2:

- `eslint.config.js`: ESLint recommended rules plus `eslint-plugin-vue` `essential`, with browser, Node and CommonJS
  globals by folder. Only `src/legacy/arcana-engine.js`, `dist/` and `release/` are skipped.
- `eslint-suppressions.json`: the baseline of findings in existing code.
- `.prettierrc.json` and `.prettierignore`: no semicolons, single quotes, 120 columns, either line ending. Code files
  that existed at `1a49ce3` are ignored, as are Markdown files and generated files.
- New scripts `lint`, `format` and `format:check`; CI now also runs `lint` and `format:check`.
- No existing source or test file changed.

## Lint and format rules for later work

- Both tools check new files without any setup.
- When the migration rewrites a file listed in `.prettierignore`, format it and remove it from the list.
- When a change removes a baseline finding, `npm run lint` fails until the baseline is pruned:
  `npm run lint -- --prune-suppressions`. Don't use `--suppress-all` to get new code through.
- The baseline counts findings per file and rule, not per line. Swapping one finding for another of the same rule in the
  same file isn't detected.
- ESLint 10 doesn't support Node 22.12.x, which `engines` still allows.

## Lint baseline

24 findings in existing code, left unchanged.

| Rule                             | Count | Where                                                                                    |
|----------------------------------|-------|------------------------------------------------------------------------------------------|
| `no-empty`                       | 8     | `preload.cjs` 1, `readPDF.js` 2, `SessionZeroReportPreview.vue` 4, `WritingWizard.vue` 1 |
| `no-unused-vars`                 | 7     | `readPDF.js` 1, `props` in four components, `sectionCompletion.js` 2                     |
| `no-control-regex`               | 5     | `campaign-backup.cjs` 1, `readPDF.js` 2, `individualReports.js` 1, `writingExport.js` 1  |
| `no-useless-escape`              | 1     | `readPDF.js`                                                                             |
| `no-regex-spaces`                | 1     | `session-zero-completion.test.cjs`                                                       |
| `vue/multi-word-component-names` | 1     | `Spellbook.vue`                                                                          |
| `vue/no-template-key`            | 1     | `WritingWizard.vue`                                                                      |

The lines inspected looked deliberate or harmless, and none was identified as a behavior bug. Not every line was
inspected. The empty `catch` blocks do hide errors, which is worth remembering when those files are migrated.

## Verified

Local, Windows 11, Node 24.14.0, npm 11.18.0, November 29, 2026.

Baseline at `1a49ce3`, before any change:

| Check           | Result                                                          |
|-----------------|-----------------------------------------------------------------|
| `npm ci`        | Passed, 370 packages                                            |
| `npm run check` | Passed: 69 JS/CJS/MJS files, 44 Vue files                       |
| `npm test`      | 101 of 101 passed                                               |
| `npm run build` | Passed; Vite warns that two chunks are over 500 kB              |
| `npm audit`     | 6 moderate, from `minimatch` under `electron-builder`; no change |

The plan records 95 of 100 tests on Linux without a full install. Missing packages probably explain the difference;
not confirmed on Linux.

### Pull request 1 in CI

[Run 46311961605](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46311961605), triggered by the
`pull_request` event for [pull request #4](https://github.com/gkarelasmec/arcana-dm-companion/pull/4) into
`migration/vue-vuetify`, at `ebe8405`: check, test and build passed on both Linux and Windows. This confirms from an
actual run that the checks run on a pull request into the integration branch. The run for `646614f` also passed, as did
both jobs of the push run for the merge commit `291087d`
([run 46312728238](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46312728238)).

### Pull request 2, local

On `migration/step-0-lint`:

| Check                  | Result                                      |
|------------------------|---------------------------------------------|
| `npm ci`               | Passed, 445 packages; same 6 audit warnings |
| `npm run lint`         | Passed with the baseline                    |
| `npm run format:check` | Passed                                      |
| `npm run check`        | Passed                                      |
| `npm test`             | 101 of 101 passed                           |
| `npm run build`        | Passed; same large-chunk warning            |

Temporary probes, removed afterwards, showed that lint fails for an error in a new file, for an extra finding in a file
with a baseline entry, and for a stale baseline entry, and that the format check fails for a badly formatted new file.
The lockfile adds only development packages and changes no existing package version.

### Pull request 2 in CI

[Run 46313351711](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46313351711) for
[pull request #5](https://github.com/gkarelasmec/arcana-dm-companion/pull/5) at `7eae2bb`, read on November 29, 2026 at
21:40 UTC: every step, including lint and the format check, passed on Linux. The Windows job was still on `npm ci`.

## Not verified

- CI on Windows for pull request #5.
- The number of tests run in CI; job logs weren't read, only step results.
- Step 0 isn't done: smoke tests, sample backups and the behavior record are still to come.
- Linux outside CI.
- The app running in a browser or in Electron. `npm ci` doesn't fetch the Electron 45.5.0 binary.
- Windows installer and portable builds.
- Backup import and export in the running app.
- Plan figures not rechecked: override counts, HTML tag count, island type count, trial merge conflicts. The other
  figures checked (engine size, line counts, `innerHTML`, `showModal`, Vue files, test files, TipTap packages) match.

## Known limits

- A pull request into `main` gets no CI run until the workflow file is on `main` or on that pull request's branch.
- `main` has no workflow; this migration doesn't push to it.

## Open questions

None.

## Next task

1. Confirm the Windows job for pull request #5 and record it here.
2. The owner merges pull request #5.
3. After the merge, start `migration/step-0-smoke`.
