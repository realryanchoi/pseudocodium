# Change Log

## Unreleased

**APS145 is no longer built in:**
- **Removed** the `@aps145` standard, its flowchart parser, its `aps…` snippets and its example. It served one specific course, so it now lives outside this extension. An `@aps145` file still opens, but without a matching standard it gets no keyword colours and its preview uses the default parser
- The flowchart renderer is unchanged, including data-structure boxes, step paths and the terminal End oval, so parsers registered from outside can still use all of it

**Extensions can add dialects:**
- Pseudocodium's `activate()` now returns an API with `registerStandard` and `registerParser` (see `src/api.ts`), so a dialect that needs its own flowchart parser can live in a separate extension. Standard files of the same name still win, and dialects that only need keywords still only need a JSON file

## 0.9.0

**Directive-scoped highlighting — standards no longer bleed across files:**
- Per-standard highlighting now lives entirely in the **semantic-token layer**, which is directive-scoped: an `@aps145` file's vocabulary only colours `@aps145` files, an `@default` file's only colours `@default` files, and so on. Previously the shared TextMate grammar coloured APS145 constructs (step numbers, decision starters, collection methods, …) on *every* `.pseudo` file regardless of directive
- Standards now group their words into distinct semantic token types — `keyword`, `type`, `function`, `constant`, `operator`, `decision` (was a single `keyword` type) — so e.g. APS145 decision starters, constants (`NOW`/`EMPTY`/`TRUE`), and type words each get their own colour. Recolour any of them via `editor.semanticTokenColorCustomizations`
- The TextMate grammar is now **standard-neutral**: it colours only comments, strings, numbers, and the `@directive` line. It cannot be made directive-aware (VS Code loads grammars statically), so keeping it neutral is what stops the cross-standard bleed
- **Consequence:** APS145 *structural* highlighting that only the grammar could do — step numbers (`1.`), sub-step letters (`A.`), `<var>` string interpolation, `.ADD`/`.NEXT` collection methods, `::Year` date selectors, `[BUTTON: …]` UI elements, `(type: X)` annotations, and `---`/`Description:` doc-block labels — is no longer coloured, because the word-level semantic layer cannot match those non-identifier patterns. Word-level highlighting (keywords, decisions, constants, types) is unaffected and now directive-correct. Restoring per-standard *structural* highlighting is future work (see TODO.md)
- Files with **no** `@directive` now show only the neutral base (comments/strings/numbers) — no opinionated keyword colouring, by design

**Standards are now data (internal groundwork):**
- Pseudocode standards are no longer hardcoded in `src/standards.ts` (removed). A standard is now a JSON file (`standards/*.json`) loaded by `src/standard/StandardRegistry.ts`; the built-in `aps145`/`default`/`generic` standards ship in that same user-authorable format. Standards resolve across three layers — bundled → global `~/.pseudocodium/standards` → workspace `.pseudocodium/standards` — with later layers overriding earlier and optional `extends` inheritance, so a course standard like `@aps145` can be retuned locally without forking
- Shipped flowchart parsers are selected by name (`flowchart.parser`) via `src/standard/parsers.ts`
- Legacy `.pseudoconfig` custom keywords are modelled as a single always-applied `custom` overlay standard rather than a separate index, collapsing two highlight paths into one
- The same keywords highlight for the same directives and flowcharts render identically; this is the plumbing for the directive-scoped, fully customizable standards above (see [docs/standard-system.md](docs/standard-system.md))

**Reload Standards command:**
- New **Pseudocodium: Reload Standards** command re-reads standard files and `.pseudoconfig` from disk and refreshes highlighting, so edits to those apply without reloading the window

**Live flowchart preview:**
- The **Preview Flowchart** panel now updates automatically as you edit the source file (debounced ~250 ms), instead of only re-rendering when the command is re-run. The panel binds to the document it was opened for; re-running the command on a different file rebinds it, and the panel tab is titled after the previewed file (`Flowchart: main.pseudo`)

**Internal:**
- The semantic-tokens provider evicts a document's cached keyword index when that document closes, so the per-document cache no longer grows for the lifetime of the session
- `media/` (the bundled Mermaid.js) is renamed to `vendor/` — it holds a third-party dependency, not extension media/assets
- The pure tokenisation logic (`cleanText`, `buildCommentStates`, `extractTokens`, …) moved out of the `vscode`-bound provider into `src/tokenize.ts` and is now unit-tested (`test/tokenize.test.ts`)
- `ROADMAP.md` merged into `TODO.md` as a single prioritized list with an explicit "Cut" section; several speculative items (LSP, config-schema validation, esbuild, single-quote matching, a formatter command) were dropped to keep scope lean

## 0.8.0

**Single `.pseudo` file type, standard chosen by directive:**
- `.pseudo` is now the one and only file type. The standard is selected purely by the `@<standard>` directive on the first line (`@aps145`, `@default`, `@generic`); with no directive, the default C-style standard applies
- The two TextMate grammars are merged into one (`syntaxes/pseudocode.tmLanguage.json`, scope `source.pseudocode`) covering both C-style and APS145 constructs, so APS145 highlighting (step numbers, decision starters, `<var>` interpolation, collection methods, doc blocks) now works on any `.pseudo` file. `<var>`/`[var]` interpolation is also highlighted inside `DISPLAY` strings
- **Removed** the `.aps` / `.aps145` extensions and the `aps145-pseudocode` language ID. Rename existing `.aps`/`.aps145` files to `.pseudo` and add `@aps145` at the top. The per-language colour rule `keyword:aps145-pseudocode` no longer applies — use `keyword:pseudocode` (semantic keywords are emitted for the single `pseudocode` language)
- Single-quoted strings are no longer highlighted as strings by the grammar, matching the extension's existing stance for semantic matching: apostrophes are common in APS145 prose (`the user's input`), so `'` is treated as plain text. Use double quotes for string literals
- `FlowchartPanel` drops its `languageId` argument; standard selection is directive-only

**APS145-conformant data-structure diagram:**
- The `Data Structures:` section renders as a flowchart with **one rectangle per structure** (APS145.md §2.2). Each rectangle shows the type name as a bold header above its attribute list, formatted exactly as the textbook writes a definition — `- name`, `- name (type: X)`, `- items (Collection of type: X)`, or `- note (free text)`
- Definitions are declarations, not control flow, so no edges connect the boxes; they stack in dependency order (a referenced structure above the one that uses it)
- Rectangles inherit their colours from the active Mermaid theme, so attribute text stays legible on both light and dark editor themes (an earlier structures chart hardcoded a dark fill that was near-invisible on light backgrounds)
- Structure node IDs are prefixed, so a structure named after a Mermaid keyword (`class` is a valid struct name in APS145 coursework) can't break the diagram grammar
- Attribute text is escaped for the flowchart label grammar (quotes and stray angle brackets become Mermaid entities)

**Flowchart terminates on an End oval (APS145.md §2.2):**
- Every function flowchart ends on an **End** stadium. When the source already ends in an explicit `End` step, that oval is the terminator; otherwise a single terminal End is synthesized, and each `RETURN` plus the final fall-through flow into it — previously a `RETURN`-terminated function (e.g. a validation helper) left a dangling node with no terminator
- A single-branch decision's implicit `else` label now derives from the branch's leading word, so `A. YES (validGrade < 0):` infers a `NO` edge instead of `otherwise`

**Fixed — circular structure references (crash):**
- A self-referential structure (a linked-list `Node` with `next (type: Node)`) or a mutually referential pair (`Employee` ↔ `Department`) threw `Circular structure reference detected`, which propagated out of `parseDocument` and killed the **entire** preview — every function flowchart included, not just the structures section
- These are ordinary data structures, not errors. Dependency ordering skips the reference that closes a cycle, and the reference simply shows in the box text, so nothing is lost

**Internal — `parse` / `render` module split:**
- The misnamed `src/mermaid/` folder (it held the parsers too) is split into `src/parse/` (parsers, shared `ParsedTypes`, structure collection/ordering) and `src/render/` (Mermaid generation, the pseudocode formatter, the webview panel)
- The recursive flowchart emitters share a single `EmitContext` instead of threading eight parameters through every call

**Documentation:**
- README reworked around an "Extending Pseudocodium" developer map: a pipeline diagram plus a where-to-change-what table covering grammar styles, flowchart generation rules, node shapes, edge emission, escaping helpers, and the standards registry
- Roadmap and maintainer/release notes moved out of the README into `ROADMAP.md`, with a near-term checklist in `TODO.md`
- Screenshots and the snippets GIF replaced with text blocks; the `images/` directory is removed
- **Fixed:** `.vscodeignore` excluded `*.md` while re-including only `LICENSE.md` and `CHANGELOG.md`, so `README.md` was never packaged into the `.vsix` — the Open VSX listing had no description page
- Corrected the `apsdocblock` description (the separator is 64 dashes, not 40)

## 0.7.0

**Documentation & project housekeeping (#7, part of #9):**
- README overhauled: new "What's New" summary, Contributing section with a codebase map and dev workflow, and "Maintainer Notes" documenting the manual steps for Visual Studio Marketplace publishing (#8)
- New CI workflow: type-check, build, and unit tests on every push and pull request
- Publish workflow fixed: `actions/actions/setup-node` → `actions/setup-node`, invalid `secrets::OVSX_PAT` syntax → `secrets.OVSX_PAT`, and tests now run before publishing (the workflow would have failed on the next tag push)
- Removed empty stray `COMMITS.md`
- Extension description now mentions the offline flowchart preview

**APS145 collections (#6):**
- `Collection of type: X` attribute annotations in `Data Structures:` blocks are now parsed as typed references (previously treated as free-form notes)
- When the element type is itself a custom structure, the structures chart draws a dashed dependency edge and dependency ordering places the element structure before the collection's owner
- Collections of primitive element types (`Collection of type: string`) are supported; they simply carry no dependency edge
- Canonical pseudocode re-emission (`PseudocodeGenerator`) round-trips `(Collection of type: X)` annotations verbatim

**Fixed — nested repeats (#3):**
- Nested loops (`while`/`for` inside another loop or an `if`) in default/C-style pseudocode now draw their loop-back edge to the real nested decision node. Previously the `DefaultParser`'s function-global step numbers were converted verbatim to top-level node IDs, so the dashed REPEAT edge pointed at a phantom node
- REPEAT targets are now resolved against the parsed step tree: exact step-path match first (APS145 `#N.A.M` absolute paths), then unique step-number match anywhere in the function, then the previous verbatim conversion as a last resort
- Regression tests added for nested `while`-in-`while`, `while`-in-`if`, and APS145 nested `REPEAT: from Step #N.A.M`

**Offline flowchart preview (#4):**
- Mermaid.js (v11.16.0, UMD build) is now bundled with the extension under `media/` and loaded from disk via the webview URI API — the flowchart preview no longer needs network access
- Webview Content Security Policy tightened: scripts run only with the per-render nonce (the `cdn.jsdelivr.net` allowance is gone)

**Customisable keyword colours (#2):**
- New `semanticTokenScopes` contribution maps the extension's semantic `keyword` tokens to TextMate scopes (`keyword.control.pseudocode` / `keyword.control.aps145`), so colour-theme and user `tokenColorCustomizations` rules apply to semantically highlighted keywords too
- New README section "Customising Keyword Colours" documenting `editor.semanticTokenColorCustomizations` (including per-language rules) and `editor.tokenColorCustomizations` with a table of the extension's commonly customised scopes

## 0.6.0

**Extensible standards registry (simplified architecture):**
- All knowledge about a pseudocode standard now lives in a single `PseudocodeStandard` entry in `src/standards.ts`: its keywords for semantic highlighting **and** its flowchart parser. Adding a new standard is now a one-file change — the `@<name>` directive, semantic highlighting, and flowchart preview all pick it up automatically (see "Adding Your Own Standard" in the README)
- The `@generic` directive now works (the `generic` keyword set existed before but was unreachable — the directive regex only accepted `@aps145`/`@default`)
- Directive parsing accepts any `@name`; unknown names are ignored. Both TextMate grammars highlight any `@name` directive, so new standards need no grammar edits
- Flowchart preview dispatches to the parser registered for the file's directive (falling back to language ID, then the default parser)

**Custom data structures (APS145):**
- `Data Structures:` blocks and inline structure definitions (`Name` header + `- attribute` lines) are parsed, deduplicated, and dependency-ordered (topological sort; circular references are reported as errors)
- Structures render as a dedicated "Data Structures" chart before the function flowcharts, with dashed dependency edges between structures
- Attributes support `(type: OtherStructure)` references and free-form `(note)` annotations
- Function `Description/Purpose:` doc blocks are parsed (purpose / Argument(s) / Return Value) and can be re-emitted in canonical textbook format via the new `PseudocodeGenerator`

**Test suite:**
- New `npm test` suite (Node's built-in test runner, no extra dependencies) covering the standards registry, directive parsing, structure collection/ordering, Mermaid generation, and pseudocode round-tripping

**Grammar fixes and improvements (default/C-style):**
- New keywords highlighted: `then`, `elseif`/`elif`, `throw`, `finally`, `until`, `repeat`, `declare`, `new`, `default`, `begin`, `mod`, `div`
- `!`, `&&`, `||` operators are now actually highlighted (the previous pattern wrapped them in word boundaries, which never match punctuation)
- Single-quoted strings are highlighted, with escape sequences
- Removed two dead `variable.parameter` rules whose lookbehinds could only ever match single-character function names

**Fixed:**
- `do`/`end` auto-closing no longer fires while typing identifiers that start with `do` (e.g. `doSomething`); use the `*do` snippets for do...end scaffolding. `do`/`end` still participate in bracket matching and indentation

**Internal simplification:**
- `Config` callback-class replaced by two plain functions (`loadConfigFile`, `mergeIndexes`); extension activation is now straightforwardly async
- Merged the two nearly identical Mermaid edge-emission paths (`emitBlock`/`emitBranchSteps`) into one
- ~90 lines of duplicated or dead code removed

## 0.5.0

**APS145 textbook conformance:**
- Parser now accepts bare `DECLARE:` (vars on continuation lines) per the textbook, not just typed `DECLARE int:` forms
- `INITIALIZE` keyword recognised as a declaration step
- Decision-question starters broadened to the full textbook vocabulary: `Is`, `Are`, `Was`, `Were`, `Do`, `Does`, `Did`, `Has`, `Have`, `Had`, `Should`, `Shall`, `Can`, `Could`, `Will`, `Would`, `May`, `Might`, `Must`, `What`, `Which`, `Who`, `Where`, `When`, `Why`, `How`, `Keep`, `Continue`
- `REPEAT: from Step #N.A.M` — nested step references are now supported as loop-back targets, not just integer top-level steps

**Nested decisions in flowcharts:**
- Decision sub-steps inside branches now have their own branches parsed and rendered, so textbook examples with 4+ levels of decision nesting work end-to-end
- Path-based node IDs (e.g. `main_s5_A_s4_B_s1`) replace the previous flat naming, so REPEAT targets at any depth resolve correctly

**Flowchart symbol fidelity to APS145 textbook:**
- Start node now reads `Start: functionName` and renders as a stadium (squashed oval) per the textbook
- DECLARE renders **inside** the flow as the first rectangle after Start, with an arrow into the first action step — no longer disconnected above the flowchart
- `<` and `>` comparison operators no longer collide with APS145 `<varName>` interpolation; operators are emitted as Mermaid HTML entities

**Grammar coverage:**
- Added `NOW`, `EMPTY`, `EMPTY COLLECTION`, `CONSTANT`, `INITIALIZE`, `Type`, `type`, `Collection of type`
- Date-part selectors highlighted: `::Year`, `::Month`, `::Day`, `::Date`, `::Hour`, `::Minute`, `::Second`, `::Time`
- Collection methods highlighted: `.ADD`, `.DELETE`, `.DELETE_AT`, `.REPLACE_AT`, `.FIRST`, `.LAST`, `.NEXT`, `.PREV`, `.AT`, `.COUNT`
- Doc-block field labels recognised in both styles: `DESCRIPTION:` / `Description/Purpose:`, `ARGUMENTS:` / `Argument(s) :`, `PARAMETER(S):`, `RETURN:` / `Return Value:`
- Decision starters highlighted as keywords at line start
- `[varName]` interpolation form recognised alongside `<varName>`

**Snippets:**
- `apsdeclare` updated to the bare-`DECLARE:` form (no longer requires a type choice)
- New snippets: `apsmain`, `apsdocblock`, `apsinitialize`, `apsif`, `apsifelse`, `apswhich`, `apsloop`, `apsdoloop`, `apscallreturn`, `apsstruct`, `apsreturn`
- `apsdecision` accepts the broader starter vocabulary

**Examples:**
- New reference docs under `examples/aps145/`: `aps145-pseudocode-template.md`, `aps145-pseudocode-example.md`, `aps145-flowchart-template.md`, `aps145-flowchart-examples.md`
- `activity4.pseudo` rewritten in textbook-standard form (three functions including a nested 3-way decision)

## 0.4.0

**Dual grammar architecture:**
- Split single grammar into `syntaxes/aps145.tmLanguage.json` (scope `source.pseudocode.aps145`) and `syntaxes/default.tmLanguage.json` (scope `source.pseudocode.default`)
- APS145 pseudocode now uses dedicated `.aps` / `.aps145` file extensions with its own language ID (`aps145-pseudocode`)
- Generic C-style pseudocode keeps `.pseudo` with the `pseudocode` language ID

**Simplified file directive:**
- Replaced `// @standard: <name>` comment directive with clean `@aps145` or `@default` at the top of the file
- Removed `// @extend:` directive — workspace-level `.pseudoconfig` covers per-project customisation
- Directive is now highlighted by both grammars as a distinct token

**Flowchart preview for default pseudocode:**
- Preview Flowchart command now works for `.pseudo` files (C-style) in addition to APS145
- New `DefaultParser` handles `function/if/else if/else/while/for/foreach` with both `do...end` and `{}` block styles
- Shared `ParsedTypes` module decouples parser interfaces from APS145-specific code
- Flowchart panel dispatches to the correct parser based on file language ID

**Other:**
- Doc block separator reduced from 10+ dashes to 3+ (`---` is now valid)
- Snippets now registered for both `pseudocode` and `aps145-pseudocode` language IDs
- Built-in standard renamed from `modern` to `default` in `standards.ts`

## 0.3.0

**Flowchart preview (Mermaid.js):**
- New command **Pseudocodium: Preview Flowchart** (`pseudocodium.previewFlowchart`) generates a live Mermaid flowchart from the active `.pseudo` file
- Accessible via the Command Palette or the editor title bar icon (when a `.pseudo` file is open)
- One flowchart per APS145 function; three new source modules isolated under `src/mermaid/`: `Aps145Parser`, `MermaidGenerator`, `FlowchartPanel`
- APS145 constructs map to correct Mermaid shapes: process box, decision diamond, subroutine box (`CALL:`), stadium for Start/End
- `REPEAT: from Step #N` renders as a dashed back-edge to the target step
- Decision steps with one explicit branch auto-add an inferred opposing edge (YES→NO, etc.)
- Multi-line `DISPLAY:` and `DECLARE:` labels include their first content line
- Webview respects VS Code dark/light theme; Mermaid rendered via CDN (requires network)

## 0.2.0

**APS145 TextMate grammar patterns:**
- Function documentation block separators (`-{10,}`) highlighted as `comment.block.documentation`
- `Description/Purpose:`, `Argument(s):`, `Return Value:` fields highlighted as documentation keywords
- Step numbers (`1.`, `2.`) at line start highlighted as `constant.numeric.step`
- Sub-step letters (`A.`, `B.`) at indented line start highlighted as `constant.character.substep`
- APS145 core keywords (`DECLARE`, `ASSIGN`, `DISPLAY`, `CALL`, `RETURN`, `REPEAT`, `END`) highlighted via TextMate grammar (no semantic highlighting required)
- `REPEAT: from Step #N` pattern parsed as compound keyword + step reference
- Collection methods (`.ADD`, `.NEXT`, `.DELETE`, `.COUNT`) highlighted as `support.function.builtin`
- String interpolation (`<varName>`) highlighted as `variable.other.interpolated`
- Type annotations (`(Type: TypeName)`, `(Collection of type: TypeName)`) highlighted
- UI interaction markers (`[BUTTON: ...]`, `[User entered value]`) highlighted as `string.other.ui-element`

**APS145 snippets:**
- `apsfunc` — Full APS145 function documentation block template
- `apsdeclare` — `DECLARE:` variable block
- `apsdecision` — `Is`/`What`/`Which` decision structure with A/B branches
- `apsrepeat` — `REPEAT: from Step #N` loop-back
- `apsassign` — `ASSIGN: var = value`
- `apsdisplay` — `DISPLAY:` output block
- `apscall` — `CALL: FunctionName(args)`
- `apscollection` — Empty collection declaration

**Examples:**
- Replaced minimal `examples/aps145.pseudo` with a comprehensive multi-function example demonstrating all APS145 syntax features

## 0.1.0

Forked from [willumz/generic-pseudocode-vscode](https://github.com/willumz/generic-pseudocode-vscode).

**New features:**
- File-level `// @standard:` directive: activate a built-in keyword set by placing the directive in the first 10 lines of any `.pseudo` file
- Three built-in standards: `aps145` (Seneca Polytechnic APS145 course), `modern` (industry pseudocode conventions), `generic` (minimal common keywords)
- `// @extend:` directive: layer additional `.pseudoconfig`-format JSON files on top of a standard, scoped to individual files
- Workspace-level `.pseudoconfig`: a config file at the workspace root is now auto-discovered and merged automatically
- Keyword sets from all sources merged with defined priority: built-in standard → global `~/.pseudoconfig` → workspace config → per-file `@extend:` files

**Bug fixes:**
- Fixed critical bug: semantic tokens provider was never registered when no `.pseudoconfig` file exists (affected all users not using custom keywords)
- Fixed custom keyword regex to correctly match identifiers containing underscores and digits (e.g. `my_keyword`, `keyword2`)

**Performance:**
- Replaced O(n²) comment detection with an O(n) single-pass precomputation, improving performance on large files
- Per-document keyword index cache: directive-based index is only rebuilt when file directives change

**Code quality:**
- Modernised TypeScript: replaced `var` with `const`/`let`, used `for...of`, added early returns
- Removed leftover debug `console.log` statements
- Updated dependencies: `@types/vscode`, `@types/node`, `typescript`; removed deprecated `vscode` devDependency
- Updated `.vscodeignore` to exclude source files and dev artifacts from the packaged extension
