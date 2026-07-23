<p align="center">
  <img src="logo.png" alt="Pseudocodium" width="96" />
</p>

<h1 align="center">Pseudocodium</h1>

<p align="center">Write pseudocode. See it as a flowchart. Instantly.</p>

<p align="center">
  <a href="https://open-vsx.org/extension/realryanchoi/pseudocodium"><img src="https://img.shields.io/open-vsx/v/realryanchoi/pseudocodium" alt="Open VSX Version"></a>
</p>

---

Pseudocodium is a VS Code / VSCodium extension for writing and visualizing pseudocode. It highlights your `.pseudo` files, gives you snippets for the constructs you write over and over, and — its whole reason for existing — turns your pseudocode into a Mermaid flowchart you can watch update as you type, entirely offline.

## What is pseudocode?

Pseudocode is plain-language code: `if`, `while`, `return`, but no compiler to please. It's how you sketch an algorithm's logic before worrying about a real language's syntax — the standard tool for planning a solution, teaching programming, or documenting a process for someone who doesn't read Python or Java.

## What is a flowchart, and why generate one?

A flowchart is the same logic, drawn as boxes and arrows — decisions as diamonds, steps as rectangles, loops as arrows that bend back on themselves. It's a different lens on the exact same algorithm: pseudocode reads top to bottom like prose, a flowchart shows the *shape* of the control flow at a glance. Many courses and specs require both.

Keeping them in sync by hand is busywork — redraw the diagram every time the pseudocode changes, or let them quietly drift apart. Pseudocodium generates the flowchart *from* your pseudocode, so there's one source of truth: edit the text, watch the diagram redraw itself.

## Why Pseudocodium exists

This started as a syntax-highlighting fork for Seneca Polytechnic's **APS145** course pseudocode, because nothing on the marketplace understood that specific textbook notation. It grew from there once a few things became clear:

- **Every course and textbook writes pseudocode differently.** `DECLARE`/`DISPLAY`/numbered steps here, `function`/`if`/`do...end` there. A tool that only understands one dialect fights you the moment your class (or your own style) doesn't match it.
- **Nobody wants to hand-draw a flowchart for every function.** If the computer already parsed your logic to highlight it, it can draw it too.
- **Not everyone can install a heavyweight toolchain, or wants their diagrams round-tripping through some third-party server.** The renderer is bundled; there's no network round trip and no separate app to install.

Pseudocodium is the result: one `.pseudo` file type that adapts to *your* pseudocode dialect, and turns it into a live diagram without leaving the editor.

## Core features

**🎨 Multi-standard highlighting** — Semantic, colour-accurate highlighting for however your pseudocode is written. Ships with Seneca's **APS145** course standard and a generic C-style standard out of the box, and you're never locked into either.

**📈 Live, offline flowchart preview** — Run one command and get a Mermaid diagram of your file in a side panel — one flowchart per function, plus a data-structures overview where relevant. It updates as you type. No internet connection, no external renderer.

**✂️ Snippets for the boilerplate** — `if`, `while`, `function`, `class`, `try/catch`, and APS145's documentation blocks and decision structures, all a <kbd>Tab</kbd> away.

**🧩 Standards you define yourself** — A "standard" — its keywords and its flowchart conventions — is a JSON file, not something baked into the extension. Write one for your own course or house style, drop it next to your project, and select it with a one-line `@directive`. No forking, no rebuild.

**🪶 One file type** — Every dialect lives under the same `.pseudo` extension. The `@directive` on line one picks the standard; there's no `.aps145` vs `.pseudo` split to manage.

## Getting started

1. Install **Pseudocodium** from [Open VSX](https://open-vsx.org/extension/realryanchoi/pseudocodium) (or the VS Code Marketplace).
2. Open or create a `.pseudo` file. Optionally, put a directive on the first line — `@aps145`, `@default`, or your own — to pick a dialect.
3. Start writing. Keywords highlight as you go; snippets are there when you want them.
4. Run **Pseudocodium: Preview Flowchart** from the Command Palette to see your logic as a live diagram.

```
@default

function grade(score) do
    if score >= 90 do
        return "A"
    else
        return "B or lower"
    end
end
```

Run the preview on that and you get a start node, a decision diamond on `score >= 90`, two branches, and an end node — generated, not drawn.

## Learn more

This README is the pitch. The **[wiki](https://github.com/realryanchoi/pseudocodium/wiki)** is where the depth lives:

- **Using pseudocode standards** — the full built-in keyword reference, how standard resolution and `extends` work, customizing colours
- **Creating your own standard** — the JSON schema, field-by-field, with worked examples
- **Architecture** — how a `.pseudo` file becomes highlighting and a diagram, and where to hook in if you want to extend the extension itself
- **Development & contributing** — building from source, running tests, project layout

See [CHANGELOG.md](CHANGELOG.md) for release history. Planned work is tracked in [Issues](https://github.com/realryanchoi/pseudocodium/issues) and the [Projects board](https://github.com/realryanchoi/pseudocodium/projects) — found a bug or want a feature? [Open an issue](https://github.com/realryanchoi/pseudocodium/issues/new).

## License

[MIT](LICENSE)
