/**
 * Renders a ParsedDocument back into canonically-formatted APS145 pseudocode,
 * following the course "Documenting Logic" conventions for where data
 * structure definitions appear and how they are formatted.
 *
 * Ordering guarantee:
 *   - When the listing declares one or more custom structures, a single
 *     `Data Structures:` block is emitted first, in its own dashed block,
 *     before the first function's `Description/Purpose:` block.
 *   - Structures are dependency-ordered (see Structures.orderStructures), so a
 *     nested/dependency structure is defined before the structure that uses it.
 *   - If no structures are declared, no `Data Structures:` block is emitted.
 */

import type {
    ParsedDocument,
    ParsedFunction,
    ParsedStructure,
    ParsedAttribute,
    ParsedDoc,
} from '../parse/ParsedTypes';

/** The dashed rule that delimits every documentation block. */
export const RULE = '-'.repeat(64);

// ---------------------------------------------------------------------------
// Structures
// ---------------------------------------------------------------------------

/**
 * Format one attribute as the textbook writes it in a structure definition:
 * `- name (type: OtherStructure)`, `- items (Collection of type: X)`,
 * `- note (free text)`, or a bare `- name`. Shared with the flowchart
 * generator so the `Data Structures:` rectangles read identically.
 */
export function formatAttribute(attr: ParsedAttribute): string {
    if (attr.structType) {
        const kind = attr.collection ? 'Collection of type' : 'type';
        return `- ${attr.name} (${kind}: ${attr.structType})`;
    }
    if (attr.note) { return `- ${attr.name} (${attr.note})`; }
    return `- ${attr.name}`;
}

function formatStructure(struct: ParsedStructure): string {
    return [struct.name, ...struct.attributes.map(formatAttribute)].join('\n');
}

/**
 * Format the `Data Structures:` block for a set of already-ordered structures,
 * including the enclosing dashed rules. Returns '' when there are none, so no
 * empty block is ever emitted.
 */
export function formatStructuresBlock(structures: ParsedStructure[]): string {
    if (structures.length === 0) { return ''; }

    const body = structures.map(formatStructure).join('\n\n');
    return [RULE, 'Data Structures:', '', body, RULE].join('\n');
}

// ---------------------------------------------------------------------------
// Function documentation
// ---------------------------------------------------------------------------

/** Emit a labelled, hanging-indented doc section (`Label: firstLine` + aligned rest). */
function formatDocSection(label: string, lines: string[]): string[] {
    const values = lines.length > 0 ? lines : ['NONE'];
    const pad = ' '.repeat(label.length);
    return values.map((v, idx) => `${idx === 0 ? label : pad}${v}`);
}

function formatDoc(doc: ParsedDoc): string {
    const out: string[] = [RULE, 'Description/Purpose:'];
    for (const line of doc.purpose) { out.push(line); }
    out.push(...formatDocSection('Argument(s) : ', doc.args));
    out.push(...formatDocSection('Return Value: ', doc.returns));
    out.push(RULE);
    return out.join('\n');
}

function formatFunction(fn: ParsedFunction): string {
    const parts: string[] = [];
    if (fn.doc) { parts.push(formatDoc(fn.doc)); }
    parts.push(`${fn.name}(${fn.params})`);
    return parts.join('\n');
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Render the full listing: the `Data Structures:` block (if any) followed by
 * each function's documentation block and header, separated by blank lines.
 */
export function generatePseudocode(doc: ParsedDocument): string {
    const blocks: string[] = [];

    const structsBlock = formatStructuresBlock(doc.structures);
    if (structsBlock) { blocks.push(structsBlock); }

    for (const fn of doc.functions) {
        blocks.push(formatFunction(fn));
    }

    return blocks.join('\n\n') + '\n';
}
