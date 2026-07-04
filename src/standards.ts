import { IndexInterface } from "./interfaces";
import { ParsedDocument } from "./mermaid/ParsedTypes";
import { parseDocument as parseAps145Document } from "./mermaid/Aps145Parser";
import { parseDefaultDocument } from "./mermaid/DefaultParser";

/**
 * A pseudocode standard (dialect) supported by the extension.
 *
 * This is the single extension point for adding a new standard: register an
 * entry in {@link STANDARDS} and everything else follows automatically —
 * the `@<name>` file directive is recognised, the keywords are used for
 * semantic highlighting, and the flowchart preview uses the given parser.
 */
export interface PseudocodeStandard {
    /** One-line human-readable description of the standard. */
    description: string;
    /**
     * Keywords for semantic highlighting, grouped by token type.
     * Only token types present in `tokenCodes` (see tokenTypes.ts) produce
     * visible highlighting; currently that is `"keyword"`.
     */
    keywords: IndexInterface;
    /**
     * Parses a document written in this standard into the shared
     * {@link ParsedDocument} shape used for Mermaid flowchart generation.
     * Reuse an existing parser (most textual standards work well with
     * `parseDefaultDocument`) or write your own.
     */
    parse: (text: string) => ParsedDocument;
}

/**
 * Registry of built-in pseudocode standards, keyed by directive name.
 * A file selects a standard by putting `@<name>` (e.g. `@aps145`) on one of
 * its first lines.
 */
export const STANDARDS: Record<string, PseudocodeStandard> = {
    /**
     * APS145 course standard (Seneca Polytechnic).
     * Statement keywords, decision-point question words, and the built-in
     * vocabulary from the APS145 textbook (NOW, EMPTY, TRUE/FALSE, etc.).
     */
    aps145: {
        description: "Seneca Polytechnic APS145 course standard (numbered steps, lettered branches)",
        keywords: {
            keyword: [
                // Statement keywords
                "DECLARE", "INITIALIZE", "ASSIGN", "DISPLAY", "CALL", "RETURN",
                "REPEAT", "END", "End", "CONSTANT",
                // Decision-point question starters
                "Is", "Are", "Was", "Were", "Do", "Does", "Did",
                "Has", "Have", "Had",
                "Should", "Shall", "Can", "Could", "Will", "Would", "May", "Might", "Must",
                "What", "Which", "Who", "Where", "When", "Why", "How",
                "Keep", "Continue",
                // Built-in values and types
                "NOW", "EMPTY", "COLLECTION",
                "TRUE", "FALSE", "NULL",
                "Type", "type", "Collection of type",
            ],
        },
        parse: parseAps145Document,
    },

    /**
     * Default (C-style) pseudocode conventions.
     * Covers structured control flow, OOP, I/O, and boolean logic.
     */
    default: {
        description: "Generic C-style pseudocode (function/if/while with do...end, braces, or indentation)",
        keywords: {
            keyword: [
                "BEGIN", "END",
                "IF", "THEN", "ELSE", "END IF",
                "WHILE", "DO", "END WHILE",
                "FOR", "TO", "STEP", "END FOR",
                "FOREACH", "IN",
                "SWITCH", "CASE", "DEFAULT", "END SWITCH",
                "FUNCTION", "PROCEDURE", "SUBROUTINE", "RETURN",
                "TRY", "CATCH", "THROW", "FINALLY",
                "BREAK", "CONTINUE",
                "CLASS", "METHOD", "NEW",
                "NULL", "TRUE", "FALSE",
                "AND", "OR", "NOT",
                "INPUT", "OUTPUT", "READ", "WRITE",
                "PROGRAM", "MODULE", "END PROGRAM", "END MODULE",
            ],
        },
        parse: parseDefaultDocument,
    },

    /**
     * Generic minimal pseudocode — a small intersection of common keywords
     * suitable for language-agnostic algorithm descriptions.
     */
    generic: {
        description: "Minimal language-agnostic keyword set",
        keywords: {
            keyword: [
                "IF", "ELSE", "END",
                "WHILE", "FOR", "FOREACH",
                "RETURN", "FUNCTION",
                "INPUT", "OUTPUT",
                "AND", "OR", "NOT",
                "TRUE", "FALSE", "NULL",
            ],
        },
        parse: parseDefaultDocument,
    },
};

/**
 * Returns the {@link PseudocodeStandard} for the named standard, or
 * `undefined` if unknown. Name matching is case-insensitive.
 *
 * @param name - Standard name (e.g. `"aps145"`, `"default"`, `"generic"`)
 */
export function resolveStandard(name: string): PseudocodeStandard | undefined {
    return STANDARDS[name.toLowerCase()];
}
