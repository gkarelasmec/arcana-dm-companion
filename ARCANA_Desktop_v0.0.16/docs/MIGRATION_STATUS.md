# Vue migration status

Handoff between sessions. The plan is [VUE_MIGRATION_PLAN.md](VUE_MIGRATION_PLAN.md); the rules are in
[CLAUDE.md](../../CLAUDE.md). Paths here are relative to `ARCANA_Desktop_v0.0.16/` unless they start with the
repository root.

## Current position

- **Step:** 0 (Safety net), pull request 1 of 4.
- **Repository:** `gkarelasmec/arcana-dm-companion`, local remote name `gkarelasmec`.
- **Integration branch:** `migration/vue-vuetify`, created from `main` at `1a49ce3`.
- **Work branch:** `migration/step-0-ci`.
- **`main` check:** still `1a49ce3` on November 29, 2026, the commit the plan reflects.

## Approved step 0 plan

Approved on November 29, 2026. Each branch starts from `migration/vue-vuetify`. Each pull request is merged before the
next one starts, and each updates this file.

| PR | Branch                     | Work                                                                                        | State       |
|----|----------------------------|---------------------------------------------------------------------------------------------|-------------|
| 1  | `migration/step-0-ci`      | Migration docs, this file, CI for check, test and build on Linux and Windows                | Open, #4    |
| 2  | `migration/step-0-lint`    | ESLint (old engine skipped) and Prettier (new files only), added to CI                      | Not started |
| 3  | `migration/step-0-smoke`   | Vitest, Vue Test Utils, Playwright smoke tests, one isolated Electron launch                | Not started |
| 4  | `migration/step-0-backups` | Made-up sample backups; import, export and reload tests; behavior record and known failures | Not started |

Decisions:

- Pull requests are opened by the repository owner from links; `gh` isn't available in the work environment.
- Ask before the first push in each session.
- Downloading the Chromium build pinned by Playwright from its CDN is approved.
- Automated checks run locally on Windows and in CI.
- Old-format sample backups will be made with made-up data from the reference HTML app and from commit `aa42808`.
- The Electron smoke test must use the isolated mode in `desktop/main.cjs` (`ARCANA_STAB_ISOLATED`,
  `ARCANA_STAB_DIAGNOSTICS`, `ARCANA_STAB_PROFILE_ID`) so it never opens a real ARCANA profile.
- Existing code that fails lint is recorded, not edited. Existing code isn't reformatted.
- From `big-bang-migration-BOOOM` (`61ccffe`), reuse test flows and made-up seed data, rewritten for Playwright. Don't
  copy its custom browser client or saved comparison results.

### Packages approved for later pull requests

None are installed yet. Confirm version compatibility when installing, and lock exact versions.

| Package                                      | Why                                                                        | Alternatives considered                  |
|----------------------------------------------|----------------------------------------------------------------------------|------------------------------------------|
| `vitest` 4.1.12                              | Tests that share the Vite setup; version 5 drops Node 20, still in `engines` | `node:test`, Jest, Vitest 5              |
| `@vue/test-utils` 2.6.0                      | Mounts Vue components                                                      | Testing Library                          |
| `jsdom` 28.1.0                               | Page environment covering the `engines` range; 31 excludes Node 24.14.0    | `happy-dom`, newer `jsdom`               |
| `@playwright/test` 1.65.1                    | Browser and Electron smoke tests                                           | The `big-bang` browser client, Cypress   |
| `eslint` 10.16.0, `@eslint/js` 10.0.1        | Catches errors; excludes only Node 22.12.x from `engines`                  | ESLint 9, Biome                          |
| `eslint-plugin-vue` 10.12.1, `globals` 17.14.0 | Vue rules; browser and Node globals                                      | Hand-written settings                    |
| `prettier` 3.10.1                            | Formats new files; must accept Windows line endings                        | ESLint style rules                       |

## Done

- Added `CLAUDE.md` (repository root) and the migration plan to the work branch, unchanged.
- Added `.github/workflows/ci.yml` (repository root): `npm ci`, check, test and build on `ubuntu-latest` and
  `windows-latest` with Node 24, for every pull request and for pushes to `migration/vue-vuetify`.
- Created this file.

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

On `migration/step-0-ci` with this pull request's files, `npm ci`, check, test (101 of 101) and build gave the same
results. The workflow file parses as YAML; GitHub hasn't run or validated it yet.

### First CI run

[Run 46311961605](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46311961605), triggered by the
`pull_request` event for [pull request 4](https://github.com/gkarelasmec/arcana-dm-companion/pull/4) into
`migration/vue-vuetify`, at `ebe8405`. Read on November 29, 2026 at 21:25 UTC:

| Job              | `npm ci` | check         | test    | build   |
|------------------|----------|---------------|---------|---------|
| `ubuntu-latest`  | Passed   | Passed        | Passed  | Passed  |
| `windows-latest` | Passed   | Still running | Pending | Pending |

## Not verified

- **CI on Windows:** the first run's Windows job hadn't finished when last read (see below). Step 0's "checks run on
  every pull request" is only partly confirmed until it passes.
- The number of tests run in CI; job logs weren't read, only step results.
- Linux outside CI.
- The app running in a browser or in Electron. `npm ci` doesn't fetch the Electron 45.5.0 binary.
- Windows installer and portable builds.
- Backup import and export in the running app.
- Plan figures not rechecked: override counts, HTML tag count, island type count, trial merge conflicts. The other
  figures checked (engine size, line counts, `innerHTML`, `showModal`, Vue files, test files, TipTap packages) match.

## Known limits

- A pull request into `main` gets no CI run until the workflow file is on `main` or on that pull request's branch.
- `main` has no workflow; this migration doesn't push to it.

## Push history

The first push was refused with a 403 from `github.com` because the signed-in account lacked write access. After
access was fixed, `migration/vue-vuetify` and `migration/step-0-ci` were confirmed on the remote on
November 29, 2026.

## Open questions

- Who does the manual Windows checks (the plan asks this to be confirmed)?

## Next task

1. Confirm the Windows job of the CI run and record the result here.
2. The owner merges pull request 4.
3. After the merge, start `migration/step-0-lint`.
