/**
 * Custom data-structure handling for APS145 pseudocode.
 *
 * Responsibilities:
 *   - parseAttribute:  turn a single `- attr (...)` line into a ParsedAttribute
 *   - collectStructures: scan a document for every structure definition,
 *     whether declared in a dedicated `Data Structures:` block or inline
 *     inside a function body. Each structure is captured once, even if
 *     several functions declare/use it.
 *   - orderStructures:  dependency-order the structures (topological sort) so a
 *     reader never meets a referenced type before it is defined. Circular
 *     references are rejected with an error rather than looping forever.
 *
 * Per the course "Documenting Logic" convention, a structure's attribute may
 * itself be a structure type, annotated `attr (type: OtherStructure)`.
 */

import type { ParsedAttribute, ParsedStructure } from './ParsedTypes';

// ---------------------------------------------------------------------------
// Attribute parsing
// ---------------------------------------------------------------------------

/** Parenthetical of the form `type: SomeStructure` (case-insensitive). */
const TYPE_ANNOTATION_RE = /^type\s*:\s*([A-Za-z_][A-Za-z0-9_]*)\s*$/i;

/** Parenthetical of the form `Collection of type: SomeType` (case-insensitive). */
const COLLECTION_ANNOTATION_RE = /^Collection\s+of\s+type\s*:\s*([A-Za-z_][A-Za-z0-9_]*)\s*$/i;

/** A structure header: a bare identifier alone on its line. */
const STRUCT_HEADER_RE = /^([A-Za-z_][A-Za-z0-9_]*)\s*$/;

/** An attribute line: leading `-` (with or without following space). */
const ATTRIBUTE_RE = /^-\s*(.+)$/;

/**
 * Parse the text after an attribute's leading `-` into a ParsedAttribute.
 * Examples:
 *   "firstName"                     -> { name: 'firstName' }
 *   "nickname (short version...)"   -> { name: 'nickname', note: 'short version...' }
 *   "name (type: NameInfo)"         -> { name: 'name', structType: 'NameInfo' }
 *   "grades (Collection of type: Grade)"
 *                                   -> { name: 'grades', structType: 'Grade', collection: true }
 */
export function parseAttribute(body: string): ParsedAttribute | null {
    const m = body.trim().match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(?:\((.*)\))?\s*$/);
    if (!m) { return null; }

    const attr: ParsedAttribute = { name: m[1] };
    const paren = m[2]?.trim();
    if (paren) {
        const collM = paren.match(COLLECTION_ANNOTATION_RE);
        const typeM = paren.match(TYPE_ANNOTATION_RE);
        if (collM) {
            attr.structType = collM[1];
            attr.collection = true;
        } else if (typeM) {
            attr.structType = typeM[1];
        } else {
            attr.note = paren;
        }
    }
    return attr;
}

// ---------------------------------------------------------------------------
// Collection
// ---------------------------------------------------------------------------

/**
 * Scan the whole document for structure definitions.
 *
 * A structure definition is a bare-identifier header line immediately followed
 * (ignoring blank lines) by one or more attribute lines beginning with `-`.
 * This shape is unambiguous against function headers (which contain `(`),
 * numbered steps (which start with a digit), and section labels (which end
 * with `:`), so the same scan captures both dedicated `Data Structures:`
 * blocks and inline definitions inside a function body.
 *
 * A structure is captured once; a later definition with the same name is
 * ignored (the definition is emitted once per listing, not per function).
 */
export function collectStructures(text: string): ParsedStructure[] {
    const lines = text.split('\n');
    const structures: ParsedStructure[] = [];
    const seen = new Set<string>();

    let i = 0;
    while (i < lines.length) {
        const trimmed = lines[i].trim();

        // A candidate header is a bare identifier that is not a label/keyword.
        const headerM = trimmed.match(STRUCT_HEADER_RE);
        if (!headerM) { i++; continue; }

        // Peek at the next non-blank line — it must be an attribute line.
        let j = i + 1;
        while (j < lines.length && !lines[j].trim()) { j++; }
        if (j >= lines.length || !ATTRIBUTE_RE.test(lines[j].trim())) {
            i++;
            continue;
        }

        // Confirmed structure definition. Collect its attributes.
        const name = headerM[1];
        const attributes: ParsedAttribute[] = [];
        i = j;
        while (i < lines.length) {
            const line = lines[i];
            const t = line.trim();
            if (!t) { i++; continue; }
            const attrM = t.match(ATTRIBUTE_RE);
            if (!attrM) { break; }
            const attr = parseAttribute(attrM[1]);
            if (attr) { attributes.push(attr); }
            i++;
        }

        if (attributes.length > 0 && !seen.has(name)) {
            seen.add(name);
            structures.push({ name, attributes });
        }
    }

    return structures;
}

// ---------------------------------------------------------------------------
// Dependency ordering (topological sort)
// ---------------------------------------------------------------------------

/**
 * Return the structures in dependency order: any structure referenced by
 * another (via an attribute `type:`) appears before the structure that uses
 * it. Structures with no inter-dependencies keep their original relative
 * order (stable sort).
 *
 * @throws Error if the structures contain a circular reference.
 */
export function orderStructures(structures: ParsedStructure[]): ParsedStructure[] {
    const byName = new Map<string, ParsedStructure>();
    for (const s of structures) { byName.set(s.name, s); }

    const ordered: ParsedStructure[] = [];
    const done = new Set<string>();        // fully emitted
    const onStack = new Set<string>();     // currently being visited (cycle guard)

    const visit = (struct: ParsedStructure, path: string[]): void => {
        if (done.has(struct.name)) { return; }
        if (onStack.has(struct.name)) {
            const cycle = [...path.slice(path.indexOf(struct.name)), struct.name].join(' -> ');
            throw new Error(`Circular structure reference detected: ${cycle}`);
        }

        onStack.add(struct.name);
        for (const attr of struct.attributes) {
            const dep = attr.structType && byName.get(attr.structType);
            if (dep) {
                visit(dep, [...path, struct.name]);
            }
        }
        onStack.delete(struct.name);

        done.add(struct.name);
        ordered.push(struct);
    };

    for (const s of structures) { visit(s, []); }
    return ordered;
}

/**
 * Convenience: collect and dependency-order in one call.
 * @throws Error on circular structure references.
 */
export function collectAndOrderStructures(text: string): ParsedStructure[] {
    return orderStructures(collectStructures(text));
}
