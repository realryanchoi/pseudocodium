/**
 * Represents the directives extracted from the header of a `.pseudo` file.
 */
export interface FileDirectives {
    /**
     * The name of the standard to apply, exactly as written (e.g. `"aps145"`).
     * Validated downstream against the standards registry via
     * `resolveStandard()`; an unknown name is silently ignored there.
     */
    standard?: string;
}

// Any `@name` on its own line. The name is validated against the standards
// registry downstream, so adding a standard to STANDARDS (standards.ts) makes
// its directive work without touching this file.
const DIRECTIVE_RE = /^@([a-zA-Z][a-zA-Z0-9_-]*)\s*$/;

/**
 * Scans the first `maxLines` lines of `text` for a standard directive.
 *
 * A directive is `@<name>` alone on a line with no leading whitespace, e.g.:
 *   @aps145   — APS145 academic pseudocode standard
 *   @default  — Generic C-style pseudocode standard
 *   @generic  — Minimal language-agnostic keyword set
 *
 * Rules:
 * - If a directive appears more than once, the last value wins.
 * - Lines that do not match are silently skipped.
 *
 * @param text     - Full document text
 * @param maxLines - Maximum number of lines to scan (default 5)
 */
export function parseDirectives(text: string, maxLines = 5): FileDirectives {
    const result: FileDirectives = {};
    const lines = text.split("\n");
    const limit = Math.min(lines.length, maxLines);

    for (let i = 0; i < limit; i++) {
        const match = DIRECTIVE_RE.exec(lines[i].trimEnd());
        if (match) {
            result.standard = match[1];
        }
    }

    return result;
}
