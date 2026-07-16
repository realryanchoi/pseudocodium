# Roadmap

Direction for Pseudocodium, roughly in priority order. See [TODO.md](TODO.md)
for the concrete near-term checklist, and [CHANGELOG.md](CHANGELOG.md) for what
has already shipped.

---

## High priority

- **Config hot-reload** — watch the `.pseudoconfig` file with `fs.watch` and
  re-register the semantic-tokens provider, rather than requiring a manual
  extension reload.
- **Config validation** — validate `.pseudoconfig` against a schema and surface
  actionable errors in the output panel.
- **Provider-level tests** — parsers and generators are covered by `npm test`;
  the VS Code-dependent pieces (`cleanText`, `buildCommentStates`,
  `extractTokens`) still need coverage via `@vscode/test-electron` or a vscode
  API stub.

## Medium priority

- **Bundle with esbuild** — replace raw `tsc` output with a single bundle to cut
  install size and activation time.
- **Surface the pseudocode formatter** — `src/render/PseudocodeGenerator.ts` can
  re-emit canonical APS145 pseudocode but is only exercised by tests today.
  Expose it as a "Format as APS145 pseudocode" command.
- **Single-quoted string support in semantic matching** — see the README's
  [Known limitations](README.md#known-limitations) for why this is nontrivial.
- **Additional semantic token types** — only `"keyword"` is supported today;
  `"type"`, `"function"`, `"variable"`, and `"class"` would allow much richer
  custom highlighting.

## Low priority

- **Language server (LSP)** — would unlock hover docs, go-to-definition, and
  rename for pseudocode symbols.
- **More snippet variants** — binary search, merge sort, recursion templates.
- **Snippet-configurable style** — a setting to choose brace vs `do...end` as
  the default expansion.

---

## Maintainer / release tasks

Tracked in the issue tracker; only the maintainer can action these.

- **Publish to the Visual Studio Marketplace**
  ([#8](https://github.com/realryanchoi/pseudocodium/issues/8)):
  1. Create a publisher at
     [marketplace.visualstudio.com/manage](https://marketplace.visualstudio.com/manage)
     (the `publisher` field in `package.json` is `realryanchoi` and must match).
  2. Create an Azure DevOps Personal Access Token with the **Marketplace →
     Manage** scope.
  3. Add it as the `VSCE_PAT` repository secret on GitHub.
  4. Uncomment the "Publish to Visual Studio Marketplace" step in
     `.github/workflows/publish.yml`.
  5. Verify the packaged `.vsix` locally first: `npx vsce package && npx vsce ls`.
- **Contributor clean-up review**
  ([#9](https://github.com/realryanchoi/pseudocodium/issues/9)) — an ongoing
  once-over. Done: single-registry standards, plain-function config loading, the
  unit-test suite, the CI workflow, the developer map, the `parse`/`render`
  module split, and APS145-conformant flowchart output (rectangle data-structure
  section, guaranteed terminal End oval). Remaining calls are subjective and are
  the maintainer's to make.
