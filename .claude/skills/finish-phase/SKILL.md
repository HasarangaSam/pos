---
name: finish-phase
description: Close out the current POS build phase. Run all checks, update docs/PROGRESS.md with a handoff note, commit to main, push if a remote exists, then tell the user to /clear.
disable-model-invocation: true
argument-hint: "[partial, optional: commit an unfinished phase as WIP]"
---

# Finish phase

## Steps
1. **Run checks** in every project that exists and was touched (`server/`, `client/`):
   ```bash
   npm run lint && npm run typecheck && npm test -- --reporter=dot && npm run build
   ```
   - Show only failing output.
   - If anything fails, fix it and re-run. **Never commit a red build**, unless the argument is `partial`. In that case commit with a `wip:` prefix and note what fails.
2. **Update `docs/PROGRESS.md`:**
   - Phases table: mark this phase `done`, or keep it `in-progress` if partial.
   - "Current phase": move to the next phase with status `todo`, unless partial.
   - "Current phase checklist": clear it back to the placeholder line, or leave the unticked items if partial.
   - "Decisions log": append any new decisions, dated (today's date).
   - "Handoff note": rewrite it with **Last finished**, **Known issues / TODO**, and **Next step**. Keep it short and concrete, because the next session starts from this alone.
   - If endpoints changed, make sure `docs/API.md` matches the code.
3. **Commit to `main`:**
   ```bash
   git add -A
   git status --short        # confirm no .env or secrets are staged
   git commit -m "feat(<server|client>): phase N – <title>" -m "<1–3 line summary>" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```
   - Use `chore:` or `docs:` when that fits better (for example phase 0 or phase 8).
4. **Push** if a remote exists:
   ```bash
   git remote get-url origin && git push origin main
   ```
   - If there is no remote, remind the user to run `git remote add origin <url>` and `git push -u origin main`.
5. **Report** in 3 lines: the phase result, the commit hash (`git log -1 --oneline`), and the next phase. End with:
   > Run `/clear`, then `/start-phase` to begin Phase N+1.
