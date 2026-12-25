/**
 * Registry of flowchart parsers, selectable by a standard's `flowchart.parser`
 * name (bind-by-name). Holds the parsers shipped with the extension plus any
 * that other extensions register for dialects no shipped parser handles (see
 * ../api.ts).
 */

import type { ParsedDocument } from '../parse/ParsedTypes';
import { parseDefaultDocument } from '../parse/DefaultParser';

export type DocumentParser = (text: string) => ParsedDocument;

/** Parsers keyed by the lowercased name a standard references in `flowchart.parser`. */
const PARSERS = new Map<string, DocumentParser>([
    ['default', parseDefaultDocument],
]);

/**
 * Add a parser under `name` (case-insensitive). Returns a function that removes
 * it again. Throws if the name is empty or already taken, shipped names included.
 */
export function registerParser(name: string, parse: DocumentParser): () => void {
    const key = name.trim().toLowerCase();
    if (!key) { throw new Error('A flowchart parser needs a name.'); }
    if (PARSERS.has(key)) { throw new Error(`Flowchart parser "${name}" is already registered.`); }

    PARSERS.set(key, parse);
    return () => {
        if (PARSERS.get(key) === parse) { PARSERS.delete(key); }
    };
}

/**
 * Resolve a parser by name (case-insensitive), or `undefined` if the name is
 * unset or unknown. Callers fall back to the `default` parser.
 */
export function resolveParser(name: string | undefined): DocumentParser | undefined {
    return name ? PARSERS.get(name.toLowerCase()) : undefined;
}
