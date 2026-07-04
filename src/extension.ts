import * as vscode from "vscode";
import * as path from "path";
import { homedir } from "os";
import { loadConfigFile, mergeIndexes } from "./Config";
import { DocumentSemanticTokensProvider } from "./DocumentSemanticTokensProvider";
import { tokenTypesLegend, tokenModifiersLegend } from "./tokenTypes";
import { FlowchartPanel } from "./mermaid/FlowchartPanel";
import { IndexInterface } from "./interfaces";

/** Entry point for the extension which runs when a file with the language
 * type "pseudocode" is opened
 */
export async function activate(context: vscode.ExtensionContext) {
    const legend = new vscode.SemanticTokensLegend(tokenTypesLegend, tokenModifiersLegend);
    const provider = new DocumentSemanticTokensProvider();

    // Custom keyword layers, lowest to highest priority:
    // global ~/.pseudoconfig, then workspace-root .pseudoconfig.
    const layers: IndexInterface[] = [];

    const globalConf = await loadConfigFile(path.join(homedir(), ".pseudoconfig"));
    if (globalConf.custom) {
        layers.push(globalConf.custom);
    }

    const workspaceRoot = vscode.workspace.workspaceFolders?.[0];
    if (workspaceRoot) {
        const wsConf = await loadConfigFile(path.join(workspaceRoot.uri.fsPath, ".pseudoconfig"));
        if (wsConf.custom) {
            layers.push(wsConf.custom);
        }
    }

    provider.baseIndex = mergeIndexes(...layers);

    for (const lang of ["pseudocode", "aps145-pseudocode"]) {
        context.subscriptions.push(
            vscode.languages.registerDocumentSemanticTokensProvider(
                { language: lang },
                provider,
                legend
            )
        );
    }

    // Command: generate and preview a Mermaid flowchart for the active pseudocode file
    context.subscriptions.push(
        vscode.commands.registerCommand("pseudocodium.previewFlowchart", () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage("Open a pseudocode file first.");
                return;
            }
            FlowchartPanel.createOrShow(
                editor.document.getText(),
                editor.document.languageId,
                context.extensionUri
            );
        })
    );
}
