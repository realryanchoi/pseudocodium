# TODO

The single source of truth for planned work. Shipped work is in
[CHANGELOG.md](CHANGELOG.md); the standard-system design is in
[docs/standard-system.md](docs/standard-system.md) (local).

Kept lean on purpose — see [Cut](#cut-deliberately-not-doing) for what was
removed and why, so it isn't re-proposed.

---

## P1 — Near-term

- [ ] **APS145 §2.2 return-value rendering.** §2.2 scopes return values to
      pseudocode, but `RETURN` currently renders as a process box flowing into the
      terminal End oval. Decide whether to keep it (document the choice) or render
      returns differently. Small, mostly a design call.

## Deferred — only if a real need appears

These are genuinely more complex; do not start them speculatively.

- [ ] **Data-driven flowchart parser (`flowchart.rules`).** One configurable
      parser reading a standard's `flowchart.rules` (decision detection,
      `statement→shape`, numbering, loop/repeat — docs/standard-system.md §4) to
      produce a `ParsedDocument`. Today a standard binds a shipped parser by name
      (`flowchart.parser`), which already covers real use. This is the
      "extensible language" part — see **docs/LEARNING.md** before starting.
- [ ] **Per-standard structural highlighting.** The word-level semantic layer
      can't colour non-identifier constructs, so the neutral grammar dropped
      APS145 step numbers (`1.`), sub-step letters (`A.`), `<var>` interpolation,
      `.ADD` methods, `::Year` selectors, `[BUTTON: …]`, `(type: X)`, and
      `---`/`Description:` labels. Restore them *per standard* without
      cross-standard bleed — likely a directive-scoped TextMate **injection**
      grammar, or standard-defined regex ranges emitted by the semantic provider.
      Same root cause as the rules parser above.
- [ ] **More snippet variants** — binary search, merge sort, recursion templates.

## Maintainer / release

- [ ] **Publish to the Visual Studio Marketplace**
      ([#8](https://github.com/realryanchoi/pseudocodium/issues/8)) — targeted at
      ~v1.0.0 (already on the Open VSX Registry). Steps:
      1. Create a publisher at
         [marketplace.visualstudio.com/manage](https://marketplace.visualstudio.com/manage)
         (must match `package.json`'s `publisher: realryanchoi`).
      2. Create an Azure DevOps PAT with the **Marketplace → Manage** scope.
      3. Add it as the `VSCE_PAT` repository secret.
      4. Uncomment the publish step in `.github/workflows/publish.yml`.
      5. Verify locally first: `npx vsce package && npx vsce ls`.

---

## Cut (deliberately not doing)

Removed to keep the project simple. Reasons recorded so they aren't re-proposed.

- **Language server (LSP)** — enormous scope for a highlighter; hover/go-to-def
  aren't worth an LSP here.
- **`.pseudoconfig`/standard schema validation + output-panel errors** —
  malformed files already skip gracefully; a validation subsystem is gold-plating.
- **Single-quoted string support in matching** — deliberately avoided: apostrophes
  are everywhere in APS145 prose (`the user's input`). Treating `'` as a delimiter
  would break more than it fixes. Use double quotes.
- **Snippet-configurable default style (brace vs `do…end`)** — low value; both
  variants already ship as separate snippets (`if` vs `ifdo`).
- **esbuild bundling** — premature for a small extension whose one big dependency
  (Mermaid) already loads from `vendor/` on disk, not the bundle.
- **"Format as APS145 pseudocode" command** — `PseudocodeGenerator` only emits a
  doc-block + signature *skeleton* (no step bodies), so a format command would
  silently drop logic. A real formatter needs the inverse of the parser — not
  worth it. (`formatAttribute` there stays; it's used by the renderer.)

## Done recently

- Additional semantic token types (`type`, `function`, `constant`, `operator`,
  `decision`) — shipped in the standard-system Phase 2.
- **Reload Standards** command — re-reads standards + `.pseudoconfig` from disk
  without a window reload (replaced the planned `fs.watch` hot-reload; a command
  avoids the cross-platform watcher complexity).
- Pruned the stale `pseudocodium-*.vsix` from the working tree.
- Documented the deliberate APS145 §1 deviation (one flowchart per function).
- Provider-level tests — extracted the pure highlighting logic (`cleanText`,
  `buildCommentStates`, `extractTokens`, …) into `src/tokenize.ts` and covered it
  with `test/tokenize.test.ts`, no `vscode` test harness needed.
- User-facing "Authoring a standard" note added to the README (create the JSON,
  run Reload Standards).
