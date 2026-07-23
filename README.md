# Pseudocodium

Syntax highlighting, snippets, and offline Mermaid diagram previews for pseudocode (`.pseudo`) files, including the Seneca Polytechnic **APS145** course standard. One file type — pick a standard with a `@directive` on the first line.

[![Open VSX Version](https://img.shields.io/open-vsx/v/realryanchoi/pseudocodium)](https://open-vsx.org/extension/realryanchoi/pseudocodium)

Highlighting covers several variants of each common keyword, so you can write in your own style without being confined to one format. Compatible with **VSCodium** and VS Code.

> Forked from [willumz/generic-pseudocode-vscode](https://github.com/willumz/generic-pseudocode-vscode) — adapted for VSCodium and the Open VSX Registry, then extended with multiple pseudocode standards and Mermaid diagram generation.

See [CHANGELOG.md](CHANGELOG.md) for release history.

---

## Contents

- [Features](#features) — [highlighting](#syntax-highlighting), [snippets](#snippets), [diagram preview](#diagram-preview), [standards](#pseudocode-standards), [custom keywords](#custom-keywords), [colours](#customising-keyword-colours)
- [**Extending Pseudocodium**](#extending-pseudocodium) — the developer's map: where to change what
- [Development](#development)
- [Known limitations](#known-limitations) · [TODO](TODO.md)

---

## Features

### Syntax Highlighting

Synonyms below are separated by spaces — any of them highlights.

**Keywords**

```
output print      e.g.  output "Hello World"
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
set               e.g.  set x = 1
switch
case
break
continue
do
end
```

**Operators** — `and &&` · `or ||` · `not !` · `in`

**Access modifiers** — `static` · `public` · `private`

**Constructs**

```
# If / else
if x > 10 do
    print "big"
else
    print "small"
end

# Loops
while i < 10 do
    set i = i + 1
end

foreach item in items do
    print item
end

# Switch
switch (grade) do
    case "A":
        print "excellent"
        break
end

# Try / catch
try do
    set result = risky()
end catch (err) do
    print err
end

# Functions & procedures
function say(x) do
    print x
end

say("Hello World")

# Classes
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

# Structs
struct Point do
    x
    y
end

# Template strings
set user = "John"
print "Hello, ${user}!"
```

---

### Snippets

Type a trigger and press <kbd>Tab</kbd>. Every snippet has an uppercase variant prefixed with `u` (`uif`, `ufor`, `ufunction`, …) that emits `IF`, `FOR`, `FUNCTION`. Snippets without the `do` suffix use brace style; `▮` marks where the cursor lands.

```
 TRIGGER          EXPANDS TO
 ───────────      ───────────────────────────────
 if          ⇥    if (condition) {
                      ▮
                  }

 ifdo        ⇥    if (condition) do
                      ▮
                  end

 ifelsedo    ⇥    if (condition) do
                      ▮
                  end else do

                  end

 whiledo     ⇥    while (condition) do
                      ▮
                  end

 functiondo  ⇥    function func(param) do
                      ▮
                  end

 classdo     ⇥    class className do
                      constructor(param) do
                          ▮
                      end
                  end

 switchdo    ⇥    switch(key) do
                      case "value":
                          ▮
                          break
                  end
```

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

#### APS145 snippets

```
 TRIGGER          EXPANDS TO
 ───────────      ───────────────────────────────
 apsif       ⇥    Is condition?
                     A. YES (technical expression):
                        1. ▮

 apsifelse   ⇥    Is condition?
                     A. YES:
                        1. ▮
                     B. NO:
                        1.

 apsdoloop   ⇥    ... mandatory iteration, checked after the body
```

| Snippet | Description |
|---|---|
| `apsmain` | Skeleton for the `main()` entry function (doc block + DECLARE + End) |
| `apsfunc` | Full APS145 function documentation block template |
| `apsdocblock` | Textbook documentation separator with Description/Argument(s)/Return Value |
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

### Diagram Preview

Run **Pseudocodium: Preview Flowchart** from the Command Palette (or click the icon in the editor title bar) with a pseudocode file open. The extension parses the file and renders, in a side panel:

1. **One data-structures section** — one rectangle per structure — if the file declares any.
2. **One flowchart per function**, in source order.

> **Note on APS145 §1** ("one flowchart per solution"): the preview deliberately renders one flowchart *per function* instead, because a function-level view is far more useful while writing and reviewing code. Compose the per-function charts mentally (or read them top-down from `main()`) for the whole-solution picture.

Mermaid.js is bundled with the extension, so the preview works **offline**.

The preview **updates live** as you edit the file (debounced), so you can watch the flowchart change while you type — no need to re-run the command. Re-running it on a different file rebinds the preview to that file.

The parser is chosen by the file's `@<standard>` directive if present, otherwise the default parser.

#### Function flowcharts

APS145 files (numbered steps, lettered branches, `REPEAT: from Step #N`) render with textbook symbol conventions. Default/C-style files (`function ... do/end`, braces, or indentation) render `if`/`else if`/`else`, `while`, and `for`/`foreach` as decision diamonds with loop-back edges.

| Step type | Mermaid shape | Looks like |
|---|---|---|
| Start / `End` | stadium `([…])` | rounded terminator |
| `CALL` (incl. `ASSIGN: x = CALL: …`) | subroutine `[[…]]` | striped rectangle |
| decision (a `?` question) | rhombus `{…}` | diamond |
| `REPEAT` | dashed edge `-. REPEAT .->` | loop-back arrow |
| `DECLARE`, `ASSIGN`, `DISPLAY`, `RETURN`, other | rectangle `[…]` | process box |

Per APS145 §2.2, every flowchart ends on an **End** oval. If the source already ends in an explicit `End` step, that stadium is the terminator; otherwise the generator synthesizes a single terminal End that each `RETURN` and the final fall-through flow into.

#### Data-structure section

Per APS145 §2.2, data-structure *definitions* are grouped into their own dedicated section, **one rectangle per structure**. Each rectangle carries the type name as a bold header above its attribute list, formatted exactly as the textbook writes a definition — `- name`, `- name (type: OtherStructure)`, `- items (Collection of type: X)`, or `- name (free-form note)`.

Definitions are declarations, not control flow, so no arrows connect them; the boxes simply stack, dependency-ordered (see `orderStructures`) so a referenced structure appears above the one that uses it.

Given this source:

```
---
Data Structures:
IngredientInfo
- name
- unit (grams, cups, etc.)

RecipeInfo
- ingredients (Collection of type: IngredientInfo)
- name
---
```

the generator emits:

```
flowchart TD
    struct_IngredientInfo["<b>IngredientInfo</b><br/>- name<br/>- unit (grams, cups, etc.)"]
    struct_RecipeInfo["<b>RecipeInfo</b><br/>- ingredients (Collection of type: IngredientInfo)<br/>- name"]
```

Self-referential structures (a linked-list `Node` with `next (type: Node)`) and mutually referential ones (`Employee` ↔ `Department`) are ordinary data structures: the reference lives in the box text, so a cycle is nothing special — the reference that closes it is simply skipped when ordering the boxes, and nothing is dropped. Node IDs are prefixed (`struct_RecipeInfo`) so a structure legitimately named after a Mermaid keyword (`class` is a valid struct name in APS145 coursework) can't break the diagram grammar.

> Data structures are an APS145 documentation concept. `parseDefaultDocument` returns none, so default-dialect files get function flowcharts only.

---

### Pseudocode Standards

Every file uses the single `.pseudo` extension. Declare a dialect with a `@<standard>` directive on the **first line** to get semantic highlighting for that standard's keywords and the matching flowchart parser — no config file, no separate file extension. With no directive, the default (C-style) standard is used.

The bundled TextMate grammar recognises both the C-style and APS145 constructs (step numbers, decision starters, `<var>` interpolation, collection methods, doc blocks) on any `.pseudo` file, so APS145 highlighting works whether or not semantic highlighting is enabled.

**Prerequisite (semantic keyword highlighting):** `editor.semanticHighlighting.enabled` must be `true`.

```
@aps145

---
Description/Purpose:
 Example using APS145 syntax
...
```

| Directive | Parser | Keywords include |
|---|---|---|
| `@aps145` | APS145 (numbered steps, lettered branches) | Statements: `DECLARE`, `INITIALIZE`, `ASSIGN`, `DISPLAY`, `CALL`, `RETURN`, `REPEAT`, `END`, `CONSTANT`. Decision starters: `Is`, `Are`, `Was`, `Were`, `Do`, `Does`, `Did`, `Has`, `Have`, `Had`, `Should`, `Shall`, `Can`, `Could`, `Will`, `Would`, `May`, `Might`, `Must`, `What`, `Which`, `Who`, `Where`, `When`, `Why`, `How`, `Keep`, `Continue`. Built-ins: `NOW`, `EMPTY`, `COLLECTION`, `TRUE`, `FALSE`, `NULL` |
| `@default` | C-style (`do…end`, braces, indentation) | `IF`, `THEN`, `ELSE`, `WHILE`, `FOR`, `FOREACH`, `FUNCTION`, `PROCEDURE`, `RETURN`, `CLASS`, `TRUE`, `FALSE`, `NULL`, `AND`, `OR`, `NOT`, `INPUT`, `OUTPUT`, and more |
| `@generic` | C-style | A minimal language-agnostic set: `IF`, `ELSE`, `END`, `WHILE`, `FOR`, `FOREACH`, `RETURN`, `FUNCTION`, `INPUT`, `OUTPUT`, `AND`, `OR`, `NOT`, `TRUE`, `FALSE`, `NULL` |

The directive must be alone on the line with no leading whitespace, within the first 5 lines. If it appears more than once, the last wins. Unknown names are ignored.

---

### Custom Keywords

Define your own keywords for semantic highlighting in a `.pseudoconfig` file — a JSON object with a `"custom"` key containing a `"keyword"` array. Names may contain letters, underscores, and digits.

```json
{
    "custom": {
        "keyword": ["myKeyword", "my_other_keyword", "keyword2"]
    }
}
```

| Location | Path | Purpose |
|---|---|---|
| Global | `~/.pseudoconfig` (Unix/macOS) or `C:\Users\{username}\.pseudoconfig` (Windows) | Applies to every pseudocode file you open |
| Workspace | `.pseudoconfig` in the workspace root | Shared project-specific keywords; auto-discovered |

When several keyword sources are active they merge in this order, later sources winning on conflict:

1. Built-in standard (`@aps145` / `@default` / `@generic`)
2. Global config (`~/.pseudoconfig`)
3. Workspace config (`.pseudoconfig`)

> After editing a config file, run **Pseudocodium: Reload Standards** from the Command Palette to apply the changes — no window reload needed. Both prerequisites and merge order also apply to the built-in standards above.

---

### Customising Keyword Colours

All highlighting is recolourable with standard editor settings — no config file needed.

**Semantic tokens** carry all per-standard vocabulary. A standard groups its words into token types (`keyword`, `type`, `function`, `constant`, `operator`, `decision`), each independently recolourable:

```json
{
    "editor.semanticTokenColorCustomizations": {
        "rules": {
            "keyword":  { "foreground": "#C586C0", "bold": true },
            "decision": { "foreground": "#569CD6" },
            "constant": { "foreground": "#4FC1FF" },
            "type":     { "foreground": "#4EC9B0" },
            "operator": { "foreground": "#D4D4D4" }
        }
    }
}
```

These apply only to files whose `@<name>` directive selects a standard — highlighting is directive-scoped, so an `@aps145` file's words never colour a `@default` file. The token types a standard may use are defined in `src/tokenTypes.ts`.

**Grammar (TextMate) scopes** cover only the standard-neutral base — comments, strings, numbers, and the `@directive` line — and are recoloured per scope:

```json
{
    "editor.tokenColorCustomizations": {
        "textMateRules": [
            {
                "scope": "keyword.control.pseudocode",
                "settings": { "foreground": "#FF79C6", "fontStyle": "bold" }
            }
        ]
    }
}
```

| Scope | What it colours |
|---|---|
| `comment.line.double-slash.pseudocode` | `//` line comments |
| `comment.block.pseudocode` | `/* … */` block comments |
| `string.quoted.double.pseudocode` | Double-quoted strings |
| `constant.numeric.integer.pseudocode`, `constant.numeric.float.pseudocode` | Numbers |
| `keyword.other.directive.pseudocode` | The `@<name>` directive line |

Everything else — keywords, decision starters, constants, type annotations — is coloured by the **semantic** layer above (the grammar is standard-neutral by design; see [docs/standard-system.md](docs/standard-system.md) §2). Use **Developer: Inspect Editor Tokens and Scopes** to find the scope or semantic type under the cursor.

---

## Extending Pseudocodium

The codebase is small on purpose. Everything flows one way: text → `ParsedDocument` → Mermaid source → webview.

```mermaid
flowchart TD
    F["<b>.pseudo file</b>"] --> D["FileDirectiveParser.ts<br/>reads @standard directive"]
    D --> R["<b>standards.ts</b><br/>STANDARDS registry<br/>(default when no directive)"]
    R -->|keywords| S["DocumentSemanticTokensProvider.ts"]
    R -->|parse| P["parse/Aps145Parser.ts<br/>parse/DefaultParser.ts"]
    P --> PD["ParsedDocument<br/>(parse/ParsedTypes.ts)"]
    PD --> M["<b>render/MermaidGenerator.ts</b>"]
    M --> C["Data Structures<br/>(one rectangle each)"]
    M --> FC["flowchart TD<br/>(one per function)"]
    C --> W["render/FlowchartPanel.ts<br/>webview"]
    FC --> W
    S --> H["semantic highlighting"]
    F --> G["syntaxes/pseudocode.tmLanguage.json"] --> H2["grammar highlighting"]
```

Parsers and generators are plain functions with **no VS Code dependencies**, so nearly everything can be developed and unit-tested without ever launching an Extension Development Host.

### Where to change what

| I want to… | Edit |
|---|---|
| Add a keyword to an existing dialect | `src/standards.ts` → `STANDARDS.<name>.keywords.keyword` |
| Add a whole new dialect | `src/standards.ts` — one registry entry, see [below](#adding-a-standard) |
| Change grammar highlighting (scopes, patterns) | `syntaxes/pseudocode.tmLanguage.json` |
| Change which lines become which node type | `classifyContent()` in `parse/Aps145Parser.ts`, `classifyLine()` in `parse/DefaultParser.ts` |
| Change flowchart **node shapes** | `nodeMarkup()` in `src/render/MermaidGenerator.ts` |
| Change flowchart **edges**, branches, implicit `else` | `emitBlock()` / `emitDecisionEdges()` in `render/MermaidGenerator.ts` |
| Change the **terminal End oval** / `RETURN` routing | `generateFunctionChart()` in `render/MermaidGenerator.ts` |
| Change how `REPEAT` targets resolve | `makeTargetResolver()` in `render/MermaidGenerator.ts` |
| Change the **data-structure rectangles** | `generateStructuresChart()` / `structNode()` in `render/MermaidGenerator.ts` |
| Change how structures are found, parsed, or ordered | `src/parse/Structures.ts` |
| Change panel CSS, Mermaid theme, or CSP | `src/render/FlowchartPanel.ts` |
| Add or edit snippets | `snippets.json` |
| Change bracket matching, auto-closing, comments | `language-configuration.json` |
| Register a language, file extension, or command | `package.json` → `contributes` |

### Highlighting layers

Highlighting comes from **two independent layers**. Know which one you are changing:

1. **TextMate grammar** (`syntaxes/pseudocode.tmLanguage.json`) — always active, no settings required, but **cannot be made directive-aware** (VS Code loads grammars statically by scope name). It is therefore deliberately **standard-neutral**: it colours only universal tokens — comments, strings, numbers, and the `@directive` line. It is *not* the place to add per-standard vocabulary; doing so would bleed onto every `.pseudo` file regardless of directive.
2. **Semantic tokens** (`src/DocumentSemanticTokensProvider.ts`) — requires `editor.semanticHighlighting.enabled`. Reads the `@<name>` directive and colours that standard's words, resolved from the **standard files** by `src/standard/StandardRegistry.ts` (plus the `.pseudoconfig` overlay). This is where all per-standard highlighting lives, and the only layer that is directive-scoped. Add a new *word* by editing a `standards/*.json` bucket.

A standard groups its words into the token types listed in `src/tokenTypes.ts` (`keyword`, `type`, `function`, `constant`, `operator`, `decision`). Each maps to a TextMate scope via the `semanticTokenScopes` contribution in `package.json`; adding a new token type means extending both. See [docs/standard-system.md](docs/standard-system.md) §2 for why the split is structured this way.

The grammar highlights any `@name` directive, and standards are pure data, so a new standard needs no grammar or code edit.

### Flowchart generation rules

`render/MermaidGenerator.ts` turns a `ParsedDocument` into Mermaid source. The unit of work is a `ParsedStep`, whose `type` is one of `declare`, `assign`, `display`, `call`, `return`, `repeat`, `end`, `decision`, `statement` (see `parse/ParsedTypes.ts`).

- **Shapes** live in `nodeMarkup()`. Every step type not explicitly cased there falls through to a plain rectangle, so adding a shape means adding a `case`.
- **Edges** live in `emitBlock()`, which walks a linear run of steps, and `emitDecisionEdges()`, which handles branches and recurses back into `emitBlock()` for nested decisions. Both share an `EmitContext` (the accumulating defs/edges plus the function's single terminal End). `repeat` and `end` emit no fall-through edge; `return` routes to the terminal End instead of the next sibling.
- **Terminal End** — `generateFunctionChart()` gives every function one End oval and emits it only when a path reaches it (`termUsed`), so a function already ending in an explicit `End` step never gets a duplicate.
- **Implicit `else`** — when a decision has exactly one branch, or when every branch terminates (`repeat`/`return`/`end`), an extra edge is drawn to the fall-through node. `inferElseLabel()` picks its label from the branch's leading word (`YES` ↔ `NO`, otherwise `otherwise`).

`escLabel()` guards the Mermaid grammar for node labels: it rewrites APS145 `<varName>` interpolation to `[varName]` so Mermaid's HTML parser doesn't read it as a tag, escapes quotes and stray angle brackets to Mermaid entities, and leaves real comparison operators (`secret < minVal`) readable.

Structure IDs are prefixed (`struct_RecipeInfo`) and the real name is carried by the node's display label, because a structure can legitimately be named after a Mermaid keyword — `class` is a valid struct name in APS145 coursework.

### Adding a standard

A pseudocode **standard** is data, not code — a JSON file loaded by `src/standard/StandardRegistry.ts`. The built-in `aps145` / `default` / `generic` standards ship as `standards/*.json` using the exact shape any user writes. See **[docs/standard-system.md](docs/standard-system.md)** for the full format and design.

A standard file names its directive, its highlight words (grouped by token type), and how it produces flowcharts — either binding a shipped parser by name or (planned) supplying data-driven rules:

```jsonc
// standards/mystandard.json  →  @mystandard
{
    "name": "mystandard",
    "description": "My course's pseudocode conventions",
    "highlight": {
        "keyword": ["BEGIN", "FINISH", "SHOW", "ASK"]
    },
    "flowchart": { "parser": "default" }   // or "aps145"
}
```

The registry resolves `@<name>` across three layers, later overriding earlier: bundled (`<ext>/standards`), global (`~/.pseudocodium/standards`), then workspace (`<workspace>/.pseudocodium/standards`). So a user can drop a `standards/aps145.json` next to their project to retune the course standard without forking the extension.

**To author your own:** save the JSON above as `~/.pseudocodium/standards/<name>.json` (global) or `<workspace>/.pseudocodium/standards/<name>.json` (project-local), write `@<name>` on the first line of a `.pseudo` file, and run **Pseudocodium: Reload Standards** — no window reload needed.

Shipped flowchart parsers are registered by name in `src/standard/parsers.ts` (`aps145`, `default`). Most keyword-based dialects bind `default`, which handles `function`/`if`/`else`/`while`/`for` with `do...end`, braces, or indentation. `parse/Aps145Parser.ts` (numbered steps, lettered branches) is the worked example for a genuinely different structure.

> **Note:** the coarse TextMate grammar (`syntaxes/pseudocode.tmLanguage.json`) is *not* directive-aware and cannot be — so it stays standard-neutral, and all per-standard colouring rides on the semantic layer above. See docs/standard-system.md §2.

---

## Development

| Path | What it is |
|---|---|
| `src/extension.ts` | Activation: loads standards, registers the semantic-tokens provider and the Preview Flowchart command |
| `standards/*.json` | **Bundled standards.** Built-in `aps145`/`default`/`generic` in the user-authorable standard format |
| `src/standard/StandardRegistry.ts` | Loads + resolves standards (bundled → global → workspace), `extends`, overlay |
| `src/standard/parsers.ts` | Shipped flowchart parsers, selectable by a standard's `flowchart.parser` name |
| `src/standard/Standard.ts` | The `Standard` type and flowchart-rule vocabulary |
| `src/DocumentSemanticTokensProvider.ts` | Semantic keyword highlighting |
| `src/Config.ts`, `src/FileDirectiveParser.ts` | `.pseudoconfig` loading and `@<name>` directive parsing |
| `src/parse/Aps145Parser.ts`, `src/parse/DefaultParser.ts` | Text → `ParsedDocument` (plain functions, no VS Code APIs) |
| `src/parse/ParsedTypes.ts` | Shared parse-model types the renderers consume |
| `src/parse/Structures.ts` | Data-structure collection, attribute parsing, dependency ordering |
| `src/render/MermaidGenerator.ts` | `ParsedDocument` → Mermaid source (flowcharts + data-structure rectangles) |
| `src/render/PseudocodeGenerator.ts` | `ParsedDocument` → canonical APS145 pseudocode text |
| `src/render/FlowchartPanel.ts` | The webview panel that renders the diagrams |
| `syntaxes/pseudocode.tmLanguage.json` | The single TextMate grammar (highlighting without semantic tokens) |
| `test/` | Unit tests (Node's built-in runner — no extra dependencies) |

```bash
npm install     # once
npm run compile # type-check + build to out/
npm test        # run the unit tests
npm run watch   # rebuild on change
```

Press <kbd>F5</kbd> to launch an Extension Development Host with the extension loaded.

---

## Known limitations

- Single-quoted strings are treated as plain text, both by the grammar and before *custom* keyword matching (`cleanText` only handles `"..."`). This is deliberate: treating every `'` as a string delimiter would break on apostrophes in prose-style pseudocode (e.g. `Is the user's input valid?`), which APS145 decision questions and `DISPLAY` text are full of. Use double quotes for string literals.
- `do`/`end` blocks are not auto-closed — this previously misfired inside identifiers like `doSomething`. Use the `*do` snippets (`ifdo`, `functiondo`, …) to scaffold them. Bracket matching and auto-indentation for `do`/`end` still work.

---

## Roadmap & maintainer notes

Planned work, priorities, and the maintainer-only release steps (Visual Studio Marketplace publishing) live in **[TODO.md](TODO.md)** — a single prioritized list, with a "Cut" section recording what was deliberately left out.

---

## License

[MIT](LICENSE.md)
