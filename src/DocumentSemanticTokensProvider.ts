import * as vscode from "vscode";
import { IndexInterface } from "./interfaces";
import { FileDirectives, parseDirectives } from "./FileDirectiveParser";
import { StandardRegistry } from "./standard/StandardRegistry";
import { mergeIndexes } from "./Config";
import { cleanText, extractTokens } from "./tokenize";

/** Shape of one per-document cache entry */
interface CacheEntry {
    fingerprint: string;
    index: IndexInterface;
}

/**
 * Deals with processing the document for the tokens to highlight.
 * A file's `@<name>` directive selects a {@link Standard} from the
 * {@link StandardRegistry}; that standard's highlight words, plus the registry's
 * always-applied overlay (legacy `.pseudoconfig` keywords), are highlighted.
 */
export class DocumentSemanticTokensProvider implements vscode.DocumentSemanticTokensProvider {
    /**
     * Per-document cache of resolved effective indexes.
     * Key: document URI string. Invalidated when file directives change.
     */
    private _cache = new Map<string, CacheEntry>();

    private readonly _onDidChange = new vscode.EventEmitter<void>();

    /**
     * Fires when highlighting must be recomputed for all documents — e.g. after
     * the standards are reloaded. VS Code re-requests tokens in response.
     */
    readonly onDidChangeSemanticTokens = this._onDidChange.event;

    constructor(private readonly _registry: StandardRegistry) {}

    /** Drop all cached indexes and ask VS Code to re-request tokens everywhere. */
    refresh(): void {
        this._cache.clear();
        this._onDidChange.fire();
    }

    dispose(): void {
        this._onDidChange.dispose();
        this._cache.clear();
    }

    async provideDocumentSemanticTokens(
        document: vscode.TextDocument,
        _token: vscode.CancellationToken
    ): Promise<vscode.SemanticTokens> {
        const documentText = document.getText();
        const effectiveIndex = await this._resolveEffectiveIndex(document, documentText);
        const tokens = extractTokens(cleanText(documentText), effectiveIndex);

        const builder = new vscode.SemanticTokensBuilder();
        tokens.forEach(val => {
            builder.push(val.line, val.startCharacter, val.length, val.type);
        });

        return builder.build();
    }

    /**
     * Returns the effective IndexInterface for a document, using cache where possible.
     * Cache is invalidated whenever the directive fingerprint changes.
     */
    private async _resolveEffectiveIndex(
        document: vscode.TextDocument,
        text: string
    ): Promise<IndexInterface> {
        const directives = parseDirectives(text);
        const fingerprint = JSON.stringify(directives);
        const uriKey = document.uri.toString();

        const cached = this._cache.get(uriKey);
        if (cached && cached.fingerprint === fingerprint) {
            return cached.index;
        }

        const index = this._buildIndex(directives);
        this._cache.set(uriKey, { fingerprint, index });
        return index;
    }

    /**
     * Drop the cached index for a closed document so the per-document cache does
     * not grow without bound over a long session. Safe to call for any URI.
     */
    evict(uri: vscode.Uri): void {
        this._cache.delete(uri.toString());
    }

    /**
     * Builds the merged effective index from all standard sources.
     *
     * Merge order (lowest → highest priority):
     * 1. The `@<name>` directive's standard highlight map (if the name resolves)
     * 2. The registry overlay (legacy `.pseudoconfig` keywords), applied to
     *    every file regardless of directive
     */
    private _buildIndex(directives: FileDirectives): IndexInterface {
        const layers: IndexInterface[] = [];

        if (directives.standard !== undefined) {
            const standard = this._registry.resolve(directives.standard);
            if (standard !== undefined) {
                layers.push(standard.highlight);
            }
            // Unknown standard name: silently skipped
        }

        const overlay = this._registry.overlay();
        if (overlay && Object.keys(overlay.highlight).length > 0) {
            layers.push(overlay.highlight);
        }

        return mergeIndexes(...layers);
    }
}
