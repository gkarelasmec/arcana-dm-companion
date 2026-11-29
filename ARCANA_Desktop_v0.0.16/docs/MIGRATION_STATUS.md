# Vue migration status

Handoff between sessions. The plan is [VUE_MIGRATION_PLAN.md](VUE_MIGRATION_PLAN.md); the rules are in
[CLAUDE.md](../../CLAUDE.md). Paths here are relative to `ARCANA_Desktop_v0.0.16/` unless they start with the
repository root.

## Current position

- **Step:** 0 (Safety net), pull request 3 of 4.
- **Repository:** `gkarelasmec/arcana-dm-companion`, local remote name `gkarelasmec`.
- **Integration branch:** `migration/vue-vuetify`, at `e5ba1f9` (merge of pull request #5).
- **Work branch:** `migration/step-0-smoke`.
- **`main` check:** still `1a49ce3` on November 29, 2026, the commit the plan reflects.

## Approved step 0 plan

Approved on November 29, 2026. Each branch starts from `migration/vue-vuetify`. Each pull request is merged before the
next one starts, and each updates this file.

| PR | Branch                     | Work                                                                                        | State       |
|----|----------------------------|---------------------------------------------------------------------------------------------|-------------|
| 1  | `migration/step-0-ci`      | Migration docs, this file, CI for check, test and build on Linux and Windows                | Merged, #4  |
| 2  | `migration/step-0-lint`    | ESLint (old engine skipped) and Prettier (new files only), added to CI                      | Merged, #5  |
| 3  | `migration/step-0-smoke`   | Vitest, Vue Test Utils, Playwright smoke tests, one isolated Electron launch                | Open, #6    |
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

All are installed at these exact versions.

| Package                                        | Why                                                                          | Alternatives considered                |
|------------------------------------------------|------------------------------------------------------------------------------|----------------------------------------|
| `vitest` 4.1.12                                | Tests that share the Vite setup; version 5 drops Node 20, still in `engines` | `node:test`, Jest, Vitest 5            |
| `@vue/test-utils` 2.4.11                       | Mounts Vue components                                                        | Testing Library, version 2.6.0         |
| `jsdom` 28.1.0                                 | Page environment covering the `engines` range; 31 excludes Node 24.14.0      | `happy-dom`, newer `jsdom`             |
| `@playwright/test` 1.65.1                      | Browser and Electron smoke tests                                             | The `big-bang` browser client, Cypress |
| `eslint` 10.16.0, `@eslint/js` 10.0.1          | Catches errors; excludes only Node 22.12.x from `engines`                    | ESLint 9, Biome                        |
| `eslint-plugin-vue` 10.12.1, `globals` 17.14.0 | Vue rules; browser and Node globals                                          | Hand-written settings                  |
| `prettier` 3.10.1                              | Formats new files; must accept Windows line endings                          | ESLint style rules                     |

- `@vue/test-utils` 2.6.0 was approved first. It brings `js-beautify` 2, whose dependencies require Node 22.22.2 or
  24.15.0 and newer, which excludes the local Node 24.14.0. Version 2.4.11 doesn't.
- `eslint-plugin-vue` also requires `vue-eslint-parser` as a peer dependency. npm installed 10.4.2 (MIT) and the
  lockfile pins it; it isn't a direct dependency. This plugin can't run without it.
- `eslint-config-prettier` isn't needed because only the plugin's `essential` rules are on.
- `npm audit` now reports 9 moderate findings, all in development packages. Six predate the migration
  (`electron-builder`); three more come with `@vue/test-utils` (`js-beautify`, `editorconfig`, `glob`).

## Done

Pull request 1 (merged):

- Added `CLAUDE.md` (repository root) and the migration plan, unchanged.
- Added `.github/workflows/ci.yml` (repository root), running for every pull request and for pushes to
  `migration/vue-vuetify`.
- Created this file.

Pull request 2 (merged):

- `eslint.config.js`, `eslint-suppressions.json` (baseline), `.prettierrc.json` and `.prettierignore`.
- Scripts `lint`, `format` and `format:check`, run in CI.

Pull request 3:

- `npm run test:unit`: 12 component tests in `tests/unit/` for the main menu, campaign library, session list, game
  launch and the Vuetify schedule field.
- `npm run test:e2e`: 14 browser tests in `tests/e2e/` against the production build on port 4183, in headless Chromium
  with an empty profile each time. Every test fails on a console error, an uncaught error, a native dialog, an HTTP
  error or a request outside the local server.
- `npm run test:electron`: 1 desktop test in `tests/electron/`. It launches with a temporary profile, checks the profile
  path, the desktop interface and the close-and-save handshake, relaunches and finds the data.
- CI: `test:unit` joins the check jobs; new browser jobs on Linux and Windows, and a desktop job on Windows. A failed
  browser job keeps its report for 7 days.
- No app code and no older test changed.

Running the tests for the first time on a machine:

```
npx playwright install --only-shell chromium
npx install-electron
```

## Behavior observed by the smoke tests

To move into the behavior record in pull request 4.

- A new campaign without a title isn't created; the dialog stays open. No message was seen.
- Opening a campaign with an unfinished Session Zero shows the welcome screen if it was never started, and the wizard
  otherwise.
- New sessions are disabled until Session Zero is complete.
- The page warns before unloading while changes are unsaved.
- A Digital session opens a Player Screen that shows only its Fullscreen button; a Traditional session opens none.
- A break stops active time. Time between Save & Exit and Resume isn't counted.

No failure was found in the flows covered.

## Not covered by tests yet

- Backup and session package import and export (pull request 4).
- Attachments, character sheet PDF import, Writing Studio exports and imports, report PDF and Word exports.
- Combat, maps and fog, audio, and content presented on the Player Screen.
- Screenshot comparison, which the plan lists under Playwright. None exists; step 2 needs it to show that old screens
  look unchanged.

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

Local runs: Windows 11, Node 24.14.0, npm 11.18.0.

Baseline at `1a49ce3`, before any change (November 29, 2026): `npm ci`, check, test (101 of 101) and build passed, and
`npm audit` reported 6 moderate findings. The plan records 95 of 100 tests on Linux without a full install. Missing
packages probably explain the difference; not confirmed on Linux outside CI.

CI, from actual runs:

- Pull request #4, [run 46311961605](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46311961605):
  check, test and build passed on Linux and Windows.
- Pull request #5, [run 46313351711](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46313351711):
  lint, format check, check, test and build passed on Linux and Windows.
- Push of the merge `e5ba1f9`,
  [run 46313676060](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46313676060): passed.
- [Pull request #6](https://github.com/gkarelasmec/arcana-dm-companion/pull/6) at `f4e6cea`,
  [run 46315920748](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46315920748): all five jobs passed
  on the first attempt. These are the check jobs and browser tests on Linux and Windows, and the desktop test on
  Windows.

Pull request 3, local, after a clean `npm ci`:

| Check                   | Result                                  |
|-------------------------|-----------------------------------------|
| `npm run lint`          | Passed with the baseline                |
| `npm run format:check`  | Passed                                  |
| `npm run check`         | Passed: 81 JS/CJS/MJS files, 44 Vue     |
| `npm test`              | 101 of 101 passed                       |
| `npm run test:unit`     | 12 of 12 passed                         |
| `npm run build`         | Passed; same large-chunk warning        |
| `npm run test:e2e`      | 14 of 14 passed; 140 of 140 over 10 runs |
| `npm run test:electron` | 1 of 1 passed; 5 of 5 over 5 runs       |

- The first format check failed on one new test file. It was formatted, and format check, lint and browser tests were
  run again.
- Temporary probes, removed afterwards, showed that a console error and an outside request fail a browser test.
- The real ARCANA profile on this machine had the same number of entries and latest change time before and after the
  desktop runs. No temporary profile was left behind.
- Playwright downloaded Chrome Headless Shell 159.0.8154.6, with its FFmpeg and Winldd helpers, from
  `cdn.playwright.dev`. Electron was unpacked from the existing local cache.

## Not verified

- The number of tests run in CI; job logs weren't read, only step results.
- Step 0 isn't done: sample backups, the behavior record and the `big-bang` script review are still to come.
- Linux outside CI.
- Windows installer and portable builds, and the installed app.
- Plan figures not rechecked: override counts, HTML tag count, island type count, trial merge conflicts. The other
  figures checked (engine size, line counts, `innerHTML`, `showModal`, Vue files, test files, TipTap packages) match.

## Known limits

- A pull request into `main` gets no CI run until the workflow file is on `main` or on that pull request's branch.
- `main` has no workflow; this migration doesn't push to it.

## Open questions

None.

## Next task

1. The owner merges pull request #6 once the run for its latest commit passes.
2. After the merge, start `migration/step-0-backups`. It includes the review of the `big-bang` test scripts: their
   source was read in part, none has been run against `main`, and their seed data isn't ported.
