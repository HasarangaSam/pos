---
name: start-phase
description: Start (or resume) the current build phase of the POS project from a fresh context, using docs/PROGRESS.md and only the matching section of docs/PLAN.md.
disable-model-invocation: true
argument-hint: "[phase number, optional]"
---

# Start phase

Goal: pick up work with the **smallest possible context**. Don't read anything not listed here until the work needs it.

## Steps
1. **Load state.** Read `docs/PROGRESS.md` (it's short). Work out the phase number N:
   - If an argument was given (`$ARGUMENTS`), use it as N.
   - Otherwise use the "Current phase" line.
2. **Load only this phase's spec**, not the whole PLAN.md:
   ```bash
   sed -n '/^## Phase N:/,/^## Phase /p' docs/PLAN.md
   ```
   (Replace N with the number. The last line printed is the next phase's heading, so ignore it.)
3. **Resume or begin.**
   - If the status is `in-progress`, continue from the Handoff note and the unticked checklist items. Run `git status --short` to see uncommitted work.
   - If the status is `todo`, set it to `in-progress` in PROGRESS.md and copy the phase's deliverables into "Current phase checklist" as `- [ ]` items.
4. **Build.**
   - Follow `CLAUDE.md`, which is already loaded, and `docs/API.md` for contracts.
   - For new server resources follow the `add-api-resource` skill. For client pages follow `add-client-page`.
   - Grep/Glob before opening files, and read only what you need. Never read `.env`, lockfiles, `node_modules/` or `dist/`.
   - Install packages with `npm install <pkgs>` inside the project folder. Don't hand-edit versions.
   - Tick checklist items in PROGRESS.md as they're finished, so an interrupted session can resume.
   - If you deviate from PLAN.md, add a dated line to the "Decisions log".
5. **Verify** the phase's "Done when" checks: run tests with `npm test -- --reporter=dot` and show only failures.
6. **Stop and report** in 3–5 lines: what was built, what's verified, and anything the user must do (for example, fill in `.env`). Then tell the user to run `/finish-phase`. Do **not** commit here.

If the phase is getting long (lots of files, or a heavy context), finish the current item and update the Handoff note. Then suggest `/compact keep phase N progress` or `/finish-phase` with a partial status.
