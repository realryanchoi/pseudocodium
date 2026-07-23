/**
 * VSCode WebviewPanel that renders pseudocode as Mermaid flowcharts.
 * The parser is chosen from the file's standard (see ../standard/StandardRegistry.ts).
 *
 * A single panel instance is reused. It binds to the document it was opened
 * for and live-updates as that document is edited (debounced), the way the
 * built-in Markdown preview does. Re-running the command on a different file
 * rebinds the panel to that file.
 */

import * as vscode from 'vscode';
import * as crypto  from 'crypto';
import * as path    from 'path';
import { generateMermaid, FunctionChart, LABEL_WRAP_CHARS } from './MermaidGenerator';
import { parseDirectives }  from '../FileDirectiveParser';
import { StandardRegistry } from '../standard/StandardRegistry';
import { resolveParser }    from '../standard/parsers';

/** Delay before re-rendering after an edit, so bursts of keystrokes coalesce. */
const UPDATE_DEBOUNCE_MS = 250;

export class FlowchartPanel {
    private static _instance: FlowchartPanel | undefined;

    private readonly _panel: vscode.WebviewPanel;
    private readonly _disposables: vscode.Disposable[] = [];

    /** The document currently mirrored by the preview. */
    private _sourceUri: vscode.Uri;
    /** Pending debounced re-render, if any. */
    private _debounce: ReturnType<typeof setTimeout> | undefined;

    // ---------------------------------------------------------------------------
    // Public static entry point
    // ---------------------------------------------------------------------------

    static createOrShow(
        document: vscode.TextDocument,
        extensionUri: vscode.Uri,
        registry: StandardRegistry,
    ): void {
        const column = vscode.window.activeTextEditor
            ? vscode.ViewColumn.Beside
            : vscode.ViewColumn.One;

        if (FlowchartPanel._instance) {
            FlowchartPanel._instance._bind(document);
            FlowchartPanel._instance._panel.reveal(column, true /* preserve focus */);
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            'pseudocodiumFlowchart',
            'Pseudocode Flowchart',
            { viewColumn: column, preserveFocus: true },
            {
                enableScripts: true,
                // Mermaid is bundled with the extension (vendor/mermaid.min.js)
                // so the preview works offline.
                localResourceRoots: [vscode.Uri.joinPath(extensionUri, 'vendor')],
            },
        );

        FlowchartPanel._instance = new FlowchartPanel(panel, document, extensionUri, registry);
    }

    // ---------------------------------------------------------------------------
    // Constructor / disposal
    // ---------------------------------------------------------------------------

    private constructor(
        panel: vscode.WebviewPanel,
        document: vscode.TextDocument,
        private readonly _extensionUri: vscode.Uri,
        private readonly _registry: StandardRegistry,
    ) {
        this._panel = panel;
        this._sourceUri = document.uri;

        // Live-update as the bound document is edited.
        vscode.workspace.onDidChangeTextDocument(
            e => {
                if (e.document.uri.toString() === this._sourceUri.toString()) {
                    this._scheduleUpdate(e.document.getText());
                }
            },
            null,
            this._disposables,
        );

        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
        this._render(document.getText());
        this._panel.title = titleFor(document.uri);
    }

    dispose(): void {
        FlowchartPanel._instance = undefined;
        if (this._debounce) { clearTimeout(this._debounce); this._debounce = undefined; }
        this._panel.dispose();
        for (const d of this._disposables) { d.dispose(); }
        this._disposables.length = 0;
    }

    // ---------------------------------------------------------------------------
    // Internal rendering
    // ---------------------------------------------------------------------------

    /** Point the preview at a (possibly new) document and render it immediately. */
    private _bind(document: vscode.TextDocument): void {
        this._sourceUri = document.uri;
        if (this._debounce) { clearTimeout(this._debounce); this._debounce = undefined; }
        this._panel.title = titleFor(document.uri);
        this._render(document.getText());
    }

    /** Coalesce rapid edits into a single re-render. */
    private _scheduleUpdate(text: string): void {
        if (this._debounce) { clearTimeout(this._debounce); }
        this._debounce = setTimeout(() => {
            this._debounce = undefined;
            this._render(text);
        }, UPDATE_DEBOUNCE_MS);
    }

    private _render(text: string): void {
        // The `@<name>` directive at the top of the file selects the standard;
        // with no (or an unknown) directive, the default standard is used. The
        // standard's flowchart parser is bound by name, falling back to `default`.
        const directive = parseDirectives(text);
        const standard =
            (directive.standard !== undefined ? this._registry.resolve(directive.standard) : undefined)
            ?? this._registry.resolve('default');
        const parse = resolveParser(standard?.flowchart?.parser) ?? resolveParser('default')!;

        const charts = generateMermaid(parse(text));
        const mermaidUri = this._panel.webview.asWebviewUri(
            vscode.Uri.joinPath(this._extensionUri, 'vendor', 'mermaid.min.js'),
        );
        this._panel.webview.html = buildHtml(charts, mermaidUri.toString());
    }
}

// ---------------------------------------------------------------------------
// HTML generation (module-level, no class state needed)
// ---------------------------------------------------------------------------

/** Panel tab title naming the previewed file, e.g. "Flowchart: main.pseudo". */
function titleFor(uri: vscode.Uri): string {
    return `Flowchart: ${path.basename(uri.fsPath)}`;
}

function escapeHtml(s: string): string {
    return s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function buildHtml(charts: FunctionChart[], mermaidSrc: string): string {
    const nonce = crypto.randomBytes(16).toString('hex');

    // Content Security Policy:
    //   - Scripts only with our nonce (bundled Mermaid + inline init)
    //   - Styles inline only (VS Code theme variables need inline style)
    const csp = [
        `default-src 'none'`,
        `script-src 'nonce-${nonce}'`,
        `style-src 'unsafe-inline'`,
        `img-src data: blob:`,          // Mermaid SVG diagrams
    ].join('; ');

    const bodyContent = charts.length === 0
        ? `<p class="empty">No functions found in this file.</p>`
        : charts.map(c => chartBlock(c)).join('\n');

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="${csp}">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Pseudocode Flowchart</title>
    <style>
        :root {
            --bg:   var(--vscode-editor-background,   #1e1e1e);
            --fg:   var(--vscode-editor-foreground,   #d4d4d4);
            --dim:  var(--vscode-descriptionForeground, #858585);
            --rule: var(--vscode-editorGroup-border,   #454545);
            --font: var(--vscode-font-family,          'Segoe UI', sans-serif);
        }
        * { box-sizing: border-box; }
        body {
            background: var(--bg);
            color: var(--fg);
            font-family: var(--font);
            font-size: 13px;
            margin: 0;
            padding: 1.5rem 2rem 3rem;
        }
        h1 {
            font-size: 0.85rem;
            font-weight: 400;
            color: var(--dim);
            margin: 0 0 1.5rem;
            letter-spacing: 0.04em;
            text-transform: uppercase;
        }
        h2 {
            font-size: 0.95rem;
            font-weight: 600;
            margin: 2.5rem 0 0.75rem;
            padding-bottom: 0.35rem;
            border-bottom: 1px solid var(--rule);
        }
        .chart-block { margin-bottom: 1rem; }
        /* Charts render at their natural size (useMaxWidth: false below) and
           scroll horizontally when the panel is too narrow. Scaling them to fit
           instead — the previous behaviour — shrank label text to nothing in a
           side-by-side panel. */
        .mermaid { background: transparent; overflow-x: auto; }
        /* Mermaid SVG inherits text colour in dark themes. No max-width: it
           would re-introduce the shrink-to-fit that useMaxWidth: false avoids. */
        .mermaid svg { display: block; }
        .empty {
            color: var(--dim);
            font-style: italic;
        }
    </style>
</head>
<body>
    <h1>Pseudocode Flowchart</h1>
    ${bodyContent}
    <script nonce="${nonce}" src="${mermaidSrc}"></script>
    <script nonce="${nonce}">
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        // VS Code injects a data-vscode-theme-kind attribute on <body>
        const themeKind = document.body.dataset.vscodeThemeKind ?? '';
        const useDark = prefersDark || themeKind.includes('dark') || themeKind.includes('high-contrast');
        mermaid.initialize({
            startOnLoad: true,
            theme: useDark ? 'dark' : 'default',
            flowchart: {
                curve: 'linear',
                // Render at natural size and let .mermaid scroll instead of
                // scaling the whole chart down to the panel width.
                useMaxWidth: false,
                // Room for a full LABEL_WRAP_CHARS line, so Mermaid does not
                // wrap a second time on top of the generator's <br/> breaks.
                wrappingWidth: ${LABEL_WRAP_CHARS * 9},
            },
            securityLevel: 'loose',
        });
    </script>
</body>
</html>`;
}

function chartBlock(c: FunctionChart): string {
    // The Mermaid source is embedded as-is inside <pre class="mermaid">.
    // escLabel() in MermaidGenerator already handles chars that could be
    // misread as HTML inside a Mermaid context.  The only HTML-unsafe chars
    // remaining in the surrounding diagram syntax (arrows, node IDs) are
    // plain ASCII and safe in a <pre> text node.
    return `    <div class="chart-block">
        <h2>${escapeHtml(c.title)}</h2>
        <pre class="mermaid">${c.mermaid}</pre>
    </div>`;
}
