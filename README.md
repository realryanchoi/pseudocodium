# Pseudocodium

> Forked from [willumz/generic-pseudocode-vscode](https://github.com/willumz/generic-pseudocode-vscode) — adapted for VSCodium and the Open VSX Registry. Extended with support for multiple pseudocode standards, and Mermaid.js flowchart generation.

A syntax highlighting, snippets, and Mermaid flowchart preview extension for pseudocode file formats (.pseudo). Syntax highlighting covers multiple variants of common keywords so you can write in your own style without being confined to a specific format.

[![Open VSX Version](https://img.shields.io/open-vsx/v/realryanchoi/pseudocodium)](https://open-vsx.org/extension/realryanchoi/pseudocodium)

Compatible with **VSCodium** and VSCode. Published on the [Open VSX Registry](https://open-vsx.org/extension/realryanchoi/pseudocodium).

---

## What's New

Unreleased (since v0.6.0):

- **Offline flowchart preview** — Mermaid.js is now bundled with the extension; the preview no longer needs network access (#4)
- **Nested repeats fixed** — nested `while`/`for` loops and APS145 `REPEAT: from Step #N.A.M` loop-backs now draw their edges to the right node (#3)
- **APS145 collections** — `Collection of type: X` attributes are parsed as typed references with dependency ordering and chart edges (#6)
- **Customisable keyword colours** — semantic keywords now map to TextMate scopes, and colour customisation is documented; see [Customising Keyword Colours](#customising-keyword-colours) (#2)
- **CI** — every push and pull request is type-checked and tested via GitHub Actions

See [CHANGELOG.md](CHANGELOG.md) for full details and past releases.

---

## Features

### Syntax Highlighting

The following items have syntax highlighting. Synonyms are separated by spaces.

#### Keywords
```
output print    e.g. output "Hello World"
input
if
else
try
catch except
import
while loop
for
foreach
return
set              e.g. set x = 1
switch
case
break
continue
do
end
```

#### Operators
```
and &&
or  ||
not !
in
```

#### Access Modifiers
```
static
public
private
```

#### Functions & Procedures
```
function
procedure

e.g.
    function say(x) do
        print x
    end

    say("Hello World")
```

#### Classes
```
class
extends
constructor

e.g.
    class A do
        constructor() do
            print "Hi"
        end
    end

    class B extends A do
        constructor() do
            print "Hi"
        end
    end
```

#### Structs
```
struct

e.g.
    struct Point do
        x
        y
    end
```

#### Template Strings
```
${}

e.g.
    set user = "John"
    print "Hello, ${user}!"
```

If Else:

![If else](images/ifelse.png)

Loops:

![Loops](images/loops.png)

Switch:

![Switch](images/switch.png)

Try Catch:

![Try catch](images/trycatch.png)

Functions:

![Functions](images/function.png)

Classes:

![Classes](images/class.png)

Structs:

![Structs](images/struct.png)

---

### Snippets

![Snippets](images/snippets.gif)

All snippets have uppercase variants prefixed with `u` (e.g. `uif`, `ufor`, `ufunction`).

| Snippet | Description |
|---|---|
| `if` / `ifdo` | If statement (brace / `do...end`) |
| `ifelse` / `ifelsedo` | If-else statement |
| `for` / `fordo` | For loop |
| `foreach` / `foreachdo` | Foreach loop |
| `while` / `whiledo` | While loop |
| `loop` / `loopdo` | Loop statement |
| `try` / `trydo` | Try-catch block |
| `switch` / `switchdo` | Switch statement |
| `function` / `functiondo` | Function definition |
| `procedure` / `proceduredo` | Procedure definition |
| `class` / `classdo` | Class definition |
| `classextends` / `classextendsdo` | Class with inheritance |
| `struct` / `structdo` | Struct definition |

#### APS145 Snippets

| Snippet | Description |
|---|---|
| `apsmain` | Skeleton for the `main()` entry function (doc block + DECLARE + End) |
| `apsfunc` | Full APS145 function documentation block template |
| `apsdocblock` | 40-dash textbook documentation separator with Description/Argument(s)/Return Value |
| `apsdeclare` | Bare `DECLARE:` variable block (textbook standard) |
| `apsinitialize` | `INITIALIZE: var = value` statement |
| `apsif` | Optional selection (one-sided IF) — single YES branch |
| `apsifelse` | Alternative selection — YES / NO branches |
| `apswhich` | Multiple alternative selection — `What`/`Which` with three labelled cases |
| `apsdecision` | Generic decision with any standard starter (Is/Does/Has/Should/…) |
| `apsloop` | Optional iteration (check first — zero or more loops) |
| `apsdoloop` | Mandatory iteration (check after — at least one loop) |
| `apsrepeat` | `REPEAT: from Step #N` (or nested `#N.A.M`) loop-back statement |
| `apsassign` | `ASSIGN: var = value` statement |
| `apsdisplay` | `DISPLAY:` output block |
| `apscall` | `CALL: FunctionName(args)` — return value ignored |
| `apscallreturn` | `ASSIGN: result = CALL: FunctionName(args)` — capture explicit return |
| `apscollection` | `EMPTY (Collection of type: TypeName)` declaration |
| `apsstruct` | `EMPTY (type: StructureName)` declaration |
| `apsreturn` | `RETURN expression` (explicit return) |

---

### Flowchart Preview

Run **Pseudocodium: Preview Flowchart** from the Command Palette (or click the icon in the editor title bar) while a pseudocode file is open. The extension parses the file and renders one [Mermaid.js](https://mermaid.js.org/) flowchart per function in a side panel.

- APS145 files (numbered steps, lettered branches, `REPEAT: from Step #N`) render with textbook symbol conventions: stadium Start/End, subroutine boxes for `CALL`, decision diamonds, and dashed loop-back edges.
- Default/C-style files (`function ... do/end`, braces, or indentation) render `if`/`else if`/`else`, `while`, and `for`/`foreach` as decision diamonds with loop-back edges.
- APS145 `Data Structures:` blocks render as a dedicated first chart, with dashed edges showing which structures reference which. Attributes may reference other structures (`(type: X)`) or collections (`(Collection of type: X)`) — both draw dependency edges when the element type is a custom structure.

The parser is selected by the file's `@<standard>` directive if present, otherwise by the file's language ID (`.aps`/`.aps145` → APS145), otherwise the default parser.

> **Offline-friendly:** Mermaid.js is bundled with the extension, so the preview works without network access.

---

### Pseudocode Standards

Pseudocodium includes built-in keyword sets for common pseudocode conventions. Declare a dialect at the top of your file to enable semantic highlighting for that standard's keywords without manually listing them in a config file.

**Prerequisite:** `editor.semanticHighlighting.enabled` must be `true` in your editor settings.

#### Declaring a Dialect

Place `@aps145`, `@default`, or `@generic` on the **first line** of your file:

```
@aps145

---
Description/Purpose:
 Example using APS145 syntax
...
```

```
@default

function binarySearch(arr, target) do
  ...
end
```

#### Available Standards

| Directive | File extensions | Keywords include |
|---|---|---|
| `@aps145` | `.aps`, `.aps145`, `.pseudo` | Statements: `DECLARE`, `INITIALIZE`, `ASSIGN`, `DISPLAY`, `CALL`, `RETURN`, `REPEAT`, `END`, `CONSTANT`. Decision starters: `Is`, `Are`, `Was`, `Were`, `Do`, `Does`, `Did`, `Has`, `Have`, `Had`, `Should`, `Shall`, `Can`, `Could`, `Will`, `Would`, `May`, `Might`, `Must`, `What`, `Which`, `Who`, `Where`, `When`, `Why`, `How`, `Keep`, `Continue`. Built-ins: `NOW`, `EMPTY`, `COLLECTION`, `TRUE`, `FALSE`, `NULL` |
| `@default` | `.pseudo` | `IF`, `THEN`, `ELSE`, `WHILE`, `FOR`, `FOREACH`, `FUNCTION`, `PROCEDURE`, `RETURN`, `CLASS`, `TRUE`, `FALSE`, `NULL`, `AND`, `OR`, `NOT`, `INPUT`, `OUTPUT`, and more |
| `@generic` | `.pseudo` | A minimal language-agnostic set: `IF`, `ELSE`, `END`, `WHILE`, `FOR`, `FOREACH`, `RETURN`, `FUNCTION`, `INPUT`, `OUTPUT`, `AND`, `OR`, `NOT`, `TRUE`, `FALSE`, `NULL` |

The directive must be alone on the line with no leading whitespace, within the first 5 lines of the file. If it appears more than once, the last one wins. Unknown names are ignored.

#### Keyword Merge Order

When multiple keyword sources are active, they are merged in this order (later sources win on conflict):

1. Built-in standard (`@aps145` / `@default`)
2. Global config (`~/.pseudoconfig`)
3. Workspace config (`.pseudoconfig` in workspace root, auto-discovered)

---

### Customisable Keywords

You can define your own custom keywords in a config file for semantic highlighting. Config files use the same JSON format regardless of where they are placed.

**Prerequisite:** `editor.semanticHighlighting.enabled` must be set to `true` in your editor settings.

The file must be a JSON object with a `"custom"` key containing a `"keyword"` array:

```json
{
    "custom": {
        "keyword": [
            "myKeyword",
            "my_other_keyword",
            "keyword2"
        ]
    }
}
```

Custom keyword names may contain letters, underscores, and digits (e.g. `my_func`, `type2`).

**Config file locations** (all are optional; all active sources are merged together):

| Location | Path | Purpose |
|---|---|---|
| Global | `~/.pseudoconfig` (Unix/macOS) or `C:\Users\{username}\.pseudoconfig` (Windows) | Applies to every pseudocode file you open |
| Workspace | `.pseudoconfig` in the workspace root folder | Shared project-specific keywords; auto-discovered |

> **Note:** You must reload the extension after editing a config file for changes to take effect.

---

### Customising Keyword Colours

All of the extension's highlighting can be recoloured with standard VS Code / VSCodium settings — no config file required.

#### Semantic keywords (standards + `.pseudoconfig` keywords)

Keywords highlighted through a standard (`@aps145`, `@default`, `@generic`) or a `.pseudoconfig` file are emitted as the semantic token type `keyword`. Recolour them in `settings.json` with:

```json
{
    "editor.semanticTokenColorCustomizations": {
        "rules": {
            "keyword": { "foreground": "#C586C0", "bold": true }
        }
    }
}
```

To scope the rule to pseudocode only (so other languages keep their theme colours), qualify it by language:

```json
{
    "editor.semanticTokenColorCustomizations": {
        "rules": {
            "keyword:pseudocode": { "foreground": "#4EC9B0" },
            "keyword:aps145-pseudocode": { "foreground": "#DCDCAA" }
        }
    }
}
```

#### Grammar (TextMate) scopes

Highlighting that comes from the built-in grammars can be recoloured per scope with `editor.tokenColorCustomizations`:

```json
{
    "editor.tokenColorCustomizations": {
        "textMateRules": [
            {
                "scope": "keyword.control.pseudocode",
                "settings": { "foreground": "#FF79C6", "fontStyle": "bold" }
            },
            {
                "scope": "keyword.control.decision.aps145",
                "settings": { "foreground": "#8BE9FD" }
            }
        ]
    }
}
```

Commonly customised scopes:

| Scope | What it colours |
|---|---|
| `keyword.control.pseudocode` | Default-dialect keywords (`if`, `while`, `return`, …) |
| `keyword.operator.logical.pseudocode` | `and`, `or`, `not`, `&&`, `\|\|`, `!` |
| `storage.type.function.pseudocode` | `function` / `procedure` |
| `string.quoted.double.pseudocode` | Strings |
| `keyword.control.aps145` | APS145 statement keywords (`DECLARE`, `ASSIGN`, `DISPLAY`, …) |
| `keyword.control.decision.aps145` | APS145 decision starters (`Is`, `Does`, `What`, …) |
| `constant.numeric.step.aps145` | APS145 step numbers (`1.`, `2.`) |
| `support.function.builtin.aps145` | APS145 collection methods (`.ADD`, `.NEXT`, …) |
| `variable.other.interpolated.aps145` | `<varName>` interpolation |

Use the **Developer: Inspect Editor Tokens and Scopes** command to discover the scope under the cursor.

---

### Adding Your Own Standard

If custom keywords in `.pseudoconfig` aren't enough — say you want your standard to have its own flowchart parsing or ship as part of the extension — everything that defines a standard lives in **one registry entry** in [`src/standards.ts`](src/standards.ts):

```ts
export const STANDARDS: Record<string, PseudocodeStandard> = {
    // ...existing standards...
    mystandard: {
        description: "My course's pseudocode conventions",
        keywords: {
            keyword: ["BEGIN", "FINISH", "SHOW", "ASK", /* ... */],
        },
        // Reuse an existing parser, or write your own
        // (text: string) => ParsedDocument — see src/mermaid/ParsedTypes.ts
        parse: parseDefaultDocument,
    },
};
```

Registering the entry is the whole job. Automatically, with no other files to touch:

- `@mystandard` at the top of a file activates the standard (the directive parser accepts any `@name` and validates it against the registry)
- The `keywords` set drives semantic highlighting for files carrying the directive
- **Preview Flowchart** uses your `parse` function for those files
- Both TextMate grammars already highlight any `@name` directive

For the parser, most keyword-style standards can simply reuse `parseDefaultDocument` (handles `function`/`if`/`else`/`while`/`for` with `do...end`, braces, or indentation). Write a custom parser only if your standard has unusual structure — `Aps145Parser.ts` (numbered steps, lettered branches) is a worked example. Parsers are plain functions from text to `ParsedDocument` with no VS Code dependencies, so they're easy to unit-test; see `test/` for examples and run them with `npm test`.

Optionally, add a TextMate grammar (`syntaxes/*.tmLanguage.json` + a `grammars` entry in `package.json`) if you want highlighting that doesn't depend on semantic tokens being enabled.

---

## Known Bugs & Limitations

- Single-quoted strings are not stripped before *custom* keyword matching (`cleanText` only handles `"..."`), so a custom keyword inside a single-quoted string may still be semantically highlighted. This is deliberate for now: treating every `'` as a string delimiter would break on apostrophes in prose-style pseudocode (e.g. `Is the user's input valid?`).
- `do`/`end` blocks are not auto-closed (this previously misfired inside identifiers like `doSomething`); use the `*do` snippets (`ifdo`, `functiondo`, …) to scaffold `do...end` blocks. Bracket matching and auto-indentation for `do`/`end` still work.

---

## Roadmap

The following improvements are planned or desirable for future releases.

### High priority

- **Config hot-reload** — watch the config file for changes with `fs.watch` and re-register the provider automatically, rather than requiring a manual extension reload.
- **Config validation** — validate `.pseudoconfig` against a schema and surface actionable error messages in VSCode's output panel when the file is malformed.
- **Provider-level tests** — the parsers and generators are covered by `npm test`; the VS Code-dependent pieces (`DocumentSemanticTokensProvider`'s `cleanText`, `buildCommentStates`, `extractTokens`) still need coverage via `@vscode/test-electron` or a vscode API stub.

### Medium priority

- **Bundle with esbuild** — replace raw `tsc` output with a single esbuild bundle to reduce install size and improve activation time.
- **Single-quoted string support in semantic matching** — the default TextMate grammar now highlights single-quoted strings, but `cleanText()` still only strips double-quoted ones (see Known Bugs for why this is nontrivial: apostrophes in prose).
- **Additional semantic token types** — currently only `"keyword"` is supported in `.pseudoconfig`. Adding `"type"`, `"function"`, `"variable"`, and `"class"` scopes would allow much richer custom highlighting.

### Low priority / future ideas

- **Language server (LSP)** — a full language server would unlock hover documentation, go-to-definition, and rename refactoring for pseudocode symbols.
- **More snippet variants** — snippets for common algorithm patterns (binary search, merge sort, recursion templates, etc.).
- **Snippet-configurable style** — a setting to choose between brace-style and `do...end`-style as the default for snippet expansion.

---

## Contributing

Contributions are welcome. The codebase is small on purpose — here is the map:

| Path | What it is |
|---|---|
| `src/extension.ts` | Activation: registers the semantic-tokens provider and the Preview Flowchart command |
| `src/standards.ts` | **The registry.** One entry per pseudocode standard: keywords + flowchart parser |
| `src/DocumentSemanticTokensProvider.ts` | Semantic keyword highlighting |
| `src/Config.ts`, `src/FileDirectiveParser.ts` | `.pseudoconfig` loading and `@standard` directive parsing |
| `src/mermaid/Aps145Parser.ts`, `src/mermaid/DefaultParser.ts` | Text → `ParsedDocument` (plain functions, no VS Code APIs) |
| `src/mermaid/MermaidGenerator.ts` | `ParsedDocument` → Mermaid flowchart syntax |
| `src/mermaid/FlowchartPanel.ts` | The webview panel that renders the charts |
| `syntaxes/` | TextMate grammars (highlighting without semantic tokens) |
| `test/` | Unit tests (`npm test`, Node's built-in runner — no extra dependencies) |

Workflow:

```bash
npm install     # once
npm run compile # type-check + build to out/
npm test        # run the unit tests
```

Press <kbd>F5</kbd> in VS Code / VSCodium to launch an Extension Development Host with the extension loaded. The parsers and generators are plain TypeScript functions with no editor dependencies, so most changes can be developed and tested without ever opening the host.

Adding a new pseudocode standard is a one-file change — see [Adding Your Own Standard](#adding-your-own-standard).

---

## Maintainer Notes (manual follow-ups)

These items are tracked in the issue tracker but need action only the maintainer can take:

- **Publish to the Visual Studio Marketplace** ([#8](https://github.com/realryanchoi/pseudocodium/issues/8)) — requires manual account setup:
  1. Create a publisher at [marketplace.visualstudio.com/manage](https://marketplace.visualstudio.com/manage) (the `publisher` field in `package.json` is `realryanchoi` and must match).
  2. Create an Azure DevOps Personal Access Token with the **Marketplace → Manage** scope.
  3. Add it as the `VSCE_PAT` repository secret on GitHub.
  4. Uncomment the "Publish to Visual Studio Marketplace" step in `.github/workflows/publish.yml`.
  5. Verify the packaged `.vsix` locally first: `npx vsce package && npx vsce ls`.
- **Contributor clean-up review** ([#9](https://github.com/realryanchoi/pseudocodium/issues/9)) — an ongoing once-over of the codebase. Already done: single-registry standards, plain-function config loading, unit-test suite, CI workflow, and a Contributing map (above). Remaining calls are subjective (e.g. whether to bundle with esbuild, whether to split the README) and should be decided by the maintainer.

---

## Release Notes

See [CHANGELOG.md](CHANGELOG.md) for the full history.

### Unreleased

- Offline flowchart preview: Mermaid.js bundled with the extension (no CDN / network dependency)
- Fixed nested `while`/`for` REPEAT loop-back edges pointing at phantom nodes
- APS145 `Collection of type: X` attributes parsed as typed references (dependency ordering + chart edges)
- Semantic keywords mapped to TextMate scopes; keyword colour customisation documented
- CI workflow (type-check + tests on every push/PR); publish workflow fixed (broken action reference and secret syntax)
- Documentation overhaul: Contributing guide, Maintainer Notes, colour customisation reference

### 0.6.0

- Extensible standards registry: keywords + flowchart parser per standard live in one `STANDARDS` entry; `@<name>` directive, highlighting, and preview all follow automatically
- `@generic` directive now reachable
- APS145 custom data structures parsed, dependency-ordered, and rendered as a dedicated chart
- Default grammar: more keywords (`then`, `elseif`, `throw`, `finally`, `until`, `mod`, `div`, …), working `!`/`&&`/`||` highlighting, single-quoted strings
- Fixed `do`/`end` auto-closing firing inside identifiers
- `npm test` unit-test suite (Node built-in test runner)

### 0.5.0

- APS145 textbook conformance: bare `DECLARE:`, `INITIALIZE`, broader decision vocabulary
- Nested decisions parsed and rendered to any depth
- `REPEAT: from Step #N.A.M` nested step-path targets supported
- `DECLARE` renders inside the flowchart (per textbook convention) instead of disconnected above
- Comparison operators (`<`, `>`) no longer collide with `<varName>` interpolation
- Grammar highlights `NOW`, `EMPTY`, date selectors, and the full collection-method set
- New reference docs under `examples/aps145/` and new APS145 snippets

### 0.4.0

- Dual grammar architecture: APS145 (`.aps`) and default C-style (`.pseudo`) as separate grammars
- `@aps145` / `@default` file directive replaces `// @standard:`
- Flowchart preview extended to `.pseudo` files

### 0.3.0

- Mermaid.js flowchart preview for APS145 pseudocode

### 0.2.0

- APS145 TextMate grammar patterns and eight new APS145 snippets

### 0.1.0

- Forked as **Pseudocodium** from [willumz/generic-pseudocode-vscode](https://github.com/willumz/generic-pseudocode-vscode) for VSCodium / Open VSX