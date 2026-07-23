import * as vscode from "vscode";
import * as path from "path";
import { homedir } from "os";
import { loadConfigFile, mergeIndexes } from "./Config";
import { DocumentSemanticTokensProvider } from "./DocumentSemanticTokensProvider";
import { tokenTypesLegend, tokenModifiersLegend } from "./tokenTypes";
import { FlowchartPanel } from "./render/FlowchartPanel";
import { IndexInterface } from "./interfaces";
import { StandardRegistry } from "./standard/StandardRegistry";

/** Entry point for the extension which runs when a file with the language
 * type "pseudocode" is opened
 */
export async function activate(context: vscode.ExtensionContext) {
    const legend = new vscode.SemanticTokensLegend(tokenTypesLegend, tokenModifiersLegend);

    const registry = new StandardRegistry();
    await loadStandards(context, registry);

    const provider = new DocumentSemanticTokensProvider(registry);
    context.subscriptions.push(provider);

    context.subscriptions.push(
        vscode.languages.registerDocumentSemanticTokensProvider(
            { language: "pseudocode" },
            provider,
            legend
        )
    );

    // Free the provider's per-document cache entry when a document closes, so
    // the cache does not grow without bound over a long editing session.
    context.subscriptions.push(
        vscode.workspace.onDidCloseTextDocument(doc => provider.evict(doc.uri))
    );

    // Command: generate and preview a Mermaid flowchart for the active pseudocode file
    context.subscriptions.push(
        vscode.commands.registerCommand("pseudocodium.previewFlowchart", () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage("Open a pseudocode file first.");
                return;
            }
            FlowchartPanel.createOrShow(
                editor.document,
                context.extensionUri,
                registry
            );
        })
    );

    // Command: re-read standard files and `.pseudoconfig` from disk and refresh
    // highlighting, so edits to those apply without reloading the window.
    context.subscriptions.push(
        vscode.commands.registerCommand("pseudocodium.reloadStandards", async () => {
            await loadStandards(context, registry);
            provider.refresh();
            vscode.window.showInformationMessage("Pseudocodium: standards reloaded.");
        })
    );
}

/**
 * (Re)load all standards into `registry` and rebuild the `.pseudoconfig` overlay.
 * Called on activation and by the "Reload Standards" command.
 *
 * Standards load lowest → highest priority: bundled with the extension, then the
 * user's global standards, then workspace standards. A user file named after a
 * bundled standard (e.g. aps145.json) overrides or extends it. Legacy
 * `.pseudoconfig` custom keywords become a single always-applied overlay
 * standard, so they highlight on every file via the one highlight path.
 */
async function loadStandards(
    context: vscode.ExtensionContext,
    registry: StandardRegistry
): Promise<void> {
    const workspaceRoot = vscode.workspace.workspaceFolders?.[0];

    const standardDirs = [
        path.join(context.extensionUri.fsPath, "standards"),
        path.join(homedir(), ".pseudocodium", "standards"),
    ];
    if (workspaceRoot) {
        standardDirs.push(path.join(workspaceRoot.uri.fsPath, ".pseudocodium", "standards"));
    }
    await registry.load(standardDirs);

    const overlayLayers: IndexInterface[] = [];
    const globalConf = await loadConfigFile(path.join(homedir(), ".pseudoconfig"));
    if (globalConf.custom) {
        overlayLayers.push(globalConf.custom);
    }
    if (workspaceRoot) {
        const wsConf = await loadConfigFile(path.join(workspaceRoot.uri.fsPath, ".pseudoconfig"));
        if (wsConf.custom) {
            overlayLayers.push(wsConf.custom);
        }
    }
    const overlayHighlight = mergeIndexes(...overlayLayers);
    // Set (or clear, on reload) the overlay so removed keywords also take effect.
    registry.setOverlay(
        Object.keys(overlayHighlight).length > 0
            ? { name: "custom", description: "Custom keywords from .pseudoconfig", highlight: overlayHighlight }
            : undefined
    );
}
