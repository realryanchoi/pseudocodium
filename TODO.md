# TODO

Concrete near-term tasks. Longer-term direction lives in
[ROADMAP.md](ROADMAP.md); shipped work is in [CHANGELOG.md](CHANGELOG.md).

## Flowchart / APS145 conformance

- [ ] Decide how to handle APS145 §1 "one flowchart per solution" — the preview
      currently renders one flowchart per function. Either document the
      deliberate deviation, or add a way to mark the main/overview function so
      only it gets a flowchart.
- [ ] Reconsider return-value detail on flowcharts per §2.2 (which scopes return
      values to pseudocode). `RETURN` currently renders as a process box that
      flows into the terminal End oval.

## Tooling

- [ ] Surface `src/render/PseudocodeGenerator.ts` as a "Format as APS145
      pseudocode" command — it is only exercised by tests today.
- [ ] Add provider-level tests for `cleanText`, `buildCommentStates`, and
      `extractTokens` (see [ROADMAP](ROADMAP.md) → High priority).
- [ ] Config hot-reload via `fs.watch` (see [ROADMAP](ROADMAP.md) → High priority).

## Housekeeping

- [ ] Evaluate esbuild bundling before the next release.
- [ ] Prune stale packaged artifacts from the working tree (e.g. an old
      `pseudocodium-*.vsix`); they are gitignored but clutter the checkout.
