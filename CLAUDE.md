@AGENTS.md

# Vue migration

These rules apply to migration work. Where they conflict with AGENTS.md or another document in this repository, these
rules win.

## Source of truth

- Follow `docs/VUE_MIGRATION_PLAN.md`.
- Don't take migration guidance or steps from any other document in any branch. This includes the root status, backlog
  and report files, and the docs on `big-bang-migration-BOOOM`. "Existing Vue migration rules" in AGENTS.md means this
  plan.
- Code and tests show how the app behaves now. If they disagree with the plan, tell me before going further.
- `docs/MIGRATION_STATUS.md` is the handoff between sessions. Read it first. Update it before you finish: done,
  verified, not verified, open questions, next task.

## Where things are

- The app is in `ARCANA_Desktop_v0.0.16/`. Paths such as `src/` in the plan are relative to it. Run npm commands there.
- Checks: `npm run check`, `npm test`, `npm run build`. Also run any checks added during the migration.
- `npm run check` doesn't compile Vue templates, so also run the build.

## Branches and publishing

- Integration branch: `migration/vue-vuetify`. Create each work branch from it, named `migration/step-<n>-<topic>`. Pull
  requests target the integration branch, never `main`.
- Ask before the first push in each session. This replaces the automatic push in AGENTS.md. After I approve, you may
  push `migration/*` branches for the rest of that session.
- Never push to `main`, force-push, delete a remote branch or merge a pull request unless I ask.
- Don't change other people's branches.
- Bring in newer `main` changes only after telling me what changed and which migrated areas it affects.

## How to work

- Do one plan step, or one slice of a step, at a time. Stop when it's done. Don't start the next one without my
  approval.
- Don't change app behavior or redesign screens as part of the migration. If you find a bug, report it; don't silently
  fix it.
- Keep database names, storage keys, stored data and package formats unchanged.
- Never use real campaign data in tests, fixtures, screenshots or commits.
- Keep TipTap and the other packages the new code uses. The package review is step 14; don't spend time on it earlier.
- Before adding a package, record why it's needed and which alternatives you considered.
- Don't weaken, skip or delete a test to make checks pass. If a test has to change, explain why.
- Report results exactly. Say what you didn't run or couldn't verify. A Linux run doesn't verify Windows behavior.
- If network or permission limits block something, tell me the exact command, error and blocked host. Don't work around
  them.