/**
 * Registry of flowchart parsers shipped with the extension, selectable by a
 * standard's `flowchart.parser` name (bind-by-name). A standard with genuinely
 * novel structure that no shipped parser handles binds to one of these; simpler
 * textual standards instead use data-driven `flowchart.rules` (see Standard.ts).
 */

import type { ParsedDocument } from '../parse/ParsedTypes';
import { parseDocument as parseAps145Document } from '../parse/Aps145Parser';
import { parseDefaultDocument } from '../parse/DefaultParser';

export type DocumentParser = (text: string) => ParsedDocument;

/** Shipped parsers, keyed by the name a standard references in `flowchart.parser`. */
export const PARSERS: Record<string, DocumentParser> = {
    aps145:  parseAps145Document,
    default: parseDefaultDocument,
};

/**
 * Resolve a shipped parser by name (case-insensitive), or `undefined` if the
 * name is unset or unknown. Callers fall back to the `default` parser.
 */
export function resolveParser(name: string | undefined): DocumentParser | undefined {
    return name ? PARSERS[name.toLowerCase()] : undefined;
}
