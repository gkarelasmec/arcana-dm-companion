# STAB-001 — Local persistence and renderer responsiveness

**Open.** Baseline: 060c2fddd4a8821cd92303a1202ea3a4e2ad86af. Actual Windows Electron acceptance is pending.

## Evidence and corrective changes

- Confirmed: the baseline serialized the whole metadata database once per save request and held those snapshots behind an unbounded promise chain. One unfinished transaction stopped progress for every subsequent save. A synthetic baseline probe reproduced one active write, three pending requests, and the unchanged saving indicator.
- The revised queue retains one active write and one latest pending batch. It serializes on dispatch. Each batch acknowledges success only after the IndexedDB transaction completes. A pending batch snapshots after failed callers have had a turn to roll back. Failed Writing Studio autosaves keep their latest Markdown and rich document dirty in memory. Explicit reconciliation retains its prior rollback semantics.
- A five-second deadline marks a delayed save. At twelve seconds the renderer requests an IndexedDB abort. The queue still waits for the actual complete or abort event. A request error or a rejected abort is not terminal. If no terminal event arrives, the queue stays blocked and the close guard warns. A retry cannot start a competing transaction. The existing compare-before-write check still detects external metadata changes.
- The existing 15-second Electron close handshake is preserved. A successful write only permits an acknowledgement when no newer revision remains unconfirmed.
- Opt-in renderer diagnostics are a 128-event in-memory ring, with durations, revision numbers and bounded queue depth. They cover editor Markdown and JSON, metadata serialization, completion fingerprints, transaction start/error/abort/complete, delayed saves, abort requests and event-loop delay. Main-process terminal events cover responsiveness and close request/acknowledgement timing. No campaign field values, paths, attachment data or error payloads are included.
- Original Windows freeze trigger remains unconfirmed. Potential causes include a stalled storage transaction, CPU-heavy renderer serialization or hashing, and other renderer work. The close warning is a symptom of an unconfirmed acknowledgement. A transaction that never yields an outcome still requires keeping the window open and using the private backup workflow if responsive. Completion hashing and editor serialization are measured but otherwise unchanged.

## Synthetic evidence

With an unresolved first write and 500 queued edit requests, metadata snapshots fell from 501 to 2. In one local Node run, total metadata serialization time fell from 3.38 ms to 0.01 ms on a 1,000-character source and from 363.48 ms to 2.39 ms on a 400,000-character source mirrored in a synthetic rich document. These timings exclude real IndexedDB, editor rendering and startup; they are not Windows acceptance results.

`tests/persistence-queue.test.cjs` exercises rapid edits, delayed acknowledgement, synthetic navigation, terminal abort after an error, a late completion after a rejected abort, rollback ordering and close protection. Writing Studio regression coverage verifies a failed autosave retains its unsaved text and original source. All 99 tests, application checks, production build and Git diff check passed. Existing Vite bundle-size warnings remain.

## Controlled Windows Electron acceptance

1. Open a fresh PowerShell window. Use both opt-in flags below. Create a new temporary profile ID for each acceptance session. Reuse that ID only for the restart check. Electron sets both userData and sessionData and validates the default partition before loading the renderer. Never import a live campaign.

   ```powershell
   Set-Location 'C:\ARCANA\arcana-dm-companion\ARCANA_Desktop_v0.0.16'
   $env:ARCANA_STAB_DIAGNOSTICS = '1'
   $env:ARCANA_STAB_ISOLATED = '1'
   $env:ARCANA_STAB_PROFILE_ID = [guid]::NewGuid().ToString('N')
   $tempRoot = node -p "require('node:os').tmpdir()"
   if ($LASTEXITCODE -ne 0 -or -not $tempRoot) { throw 'Could not resolve the temporary directory.' }
   $profile = Join-Path $tempRoot "arcana-stab-$env:ARCANA_STAB_PROFILE_ID"
   New-Item -ItemType Directory -Path $profile -ErrorAction Stop | Out-Null
   npm.cmd run build
   if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
   npm.cmd run desktop:run
   ```

2. Use the built-in synthetic campaign or create a disposable synthetic campaign. In Session Zero Campaign Story, edit the manuscript and an antagonist dossier. Repeat with a long pasted synthetic rich document. Type rapidly, navigate away and back, and verify the latest revisions, rich formatting and section confirmation history. Check Windows Task Manager CPU, memory and responsiveness during the run.
3. Open Window > Toggle Developer Tools and evaluate `arcanaPersistenceDiagnostics()`. Capture the ring soon after any stall. Compare `renderer-delay`, editor and metadata serialization times, save revisions and transaction outcomes. With a responsive renderer and an unmatched transaction start, investigate storage. With delayed event-loop samples and renderer unresponsiveness, investigate CPU or main-thread work.
4. Request window close during an active edit. Verify either a confirmed save or the existing data safety warning. Choose **Keep ARCANA open** for an unconfirmed save. Check the main-process terminal for the close acknowledgement or its timeout. Once saved and closed, run npm.cmd run desktop:run again in the same PowerShell window without changing the profile ID. Confirm the same disposable path in the terminal and verify the saved content. Capture renderer diagnostics before closing because they are held in memory. Use the automated fault injection tests for deterministic slow, stalled and aborted writes. Do not fault-inject the live profile.
5. Close the diagnostic PowerShell window to discard the flags. Keep STAB-001 open until the isolated Windows run succeeds and any recurrence is correlated with the collected evidence.

## STAB-002 � Player Preparation Kit

Implemented and awaiting visual acceptance. The kit is collapsed by default and projected only for Session Zero Players & Party (displayed step 03, stable step ID 4). Existing official 2014/2024 links, ruleset selection and offline Character Chronicle generation remain available. Verify the kit is absent from Campaign, World & Tone and Rules & Configuration.

## STAB-003 � Shared Writing Studio

Implemented and awaiting visual acceptance. The pre-Vue editor at 2571399 provided compact recognizable controls, a wrapping row, and a dark bordered manuscript set into the ARCANA panel. The shared Vue editor restores those characteristics with local MDI SVGs, grouped tool controls, focus/active cues, and a separate document action row. The previous Vue template hid many formatting options behind a single More tools toggle and sent mixed icon-only and label-only controls through one row. The new toolbar renders icon content explicitly, exposes basic formatting together, and opens small dedicated panels for inserts and advanced tools. Export includes Markdown, private PDF and DOCX, plus original, recovery and rich JSON options where applicable.

Visual checklist: check the shared editor in World manuscript, Campaign Manuscript, Opening Narration, antagonist/arc/secret dossiers, location lore, character backstory, briefings, Session Zero notes/decisions/tasks, and Preparation manuscript/read-only opening reference. Test narrow and wide windows, keyboard focus and shortcuts, wrapping, selection retention, active states, undo/redo, toolbar panels, conflict/recovery export, Read Mode, Fullscreen, and private output. The source integration and template checks passed; actual Windows icon visibility and interaction remain manual.

## STAB-004 � Live and disposable storage

Source-verified routing: a normal launch resolves the profile under Electron appData as ARCANA Dungeon Master Companion. An isolated launch sets both userData and sessionData to the disposable profile and verifies the default session's storagePath before renderer startup. Metadata, attachments and the legacy localStorage fallback use the active origin and partition. Seeing only Crimson House in a fresh disposable profile is expected. No live files, campaigns or backups were inspected during this pass.

To verify originals non-destructively, the maintainer can list the known backup directory and inspect file sizes and timestamps without opening, moving, or replacing originals. For a content check, make a copy of a known backup outside the repository and import only that copy in a disposable profile. This verifies the backup version. To verify the latest live version, the maintainer can inspect the campaign list in an already-running normal installation after checking which profile it uses. If the normal app is closed, defer that check until an explicitly authorized normal-profile review. Do not point the diagnostic build at live storage to prove it contains a campaign.

## Private collaborator preview brief � TakisMa

Branch: feature/vuetify-foundation. Protected master checkpoint: 060c2fddd4a8821cd92303a1202ea3a4e2ad86af. GitHub currently reports that the configured origin is public. The private preview is withheld until the maintainer provides or confirms a private destination. Share only reviewed source, never the maintainer's profile, storage, export output, campaign backups or diagnostics that have been mixed with unrelated console messages.

Installation from a private checkout or archive that includes the stabilization changes: use the Node version range declared in package.json, open PowerShell in ARCANA_Desktop_v0.0.16, and run npm.cmd ci. Then use the isolated launch commands above, retaining the same profile ID during the reboot test. After installation, local application workflows can be exercised offline. Official sheet links deliberately open the web browser.

Prioritize feedback on Campaign Story save responsiveness, toolbar clarity and keyboard operation, the Player Preparation Kit placement, report privacy, regional formatting, and recovery with synthetic attachments. STAB-001 remains open. Advancement requires maintainer visual and restore acceptance before further rollout. Break Frequency remains optional pending a decision. PDF, Word, printing and backup acceptance still apply, as do the documented build-size and packaging advisory items.

Validation: 101 tests, application checks, production build and git diff validation passed. Windows visual acceptance has not been performed for this revision.
