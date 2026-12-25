/**
 * Converts a ParsedDocument into Mermaid diagram syntax.
 * One flowchart is generated per function, preceded by a single "Data
 * Structures" flowchart (one rectangle per structure) when the document
 * declares any (see generateStructuresChart).
 *
 * Conventions:
 *   - Start node is a stadium ([(Start: name)]).
 *   - DECLARE renders in the flow as the first rectangle after Start (not disconnected).
 *   - CALL renders as a striped/subroutine rectangle ([[label]]) — a closed-box call.
 *   - Decision is a diamond ({label}) with labelled outgoing edges per branch.
 *   - REPEAT renders as a dashed back-edge to the target step (top-level or nested).
 *   - Every flowchart ends at an End stadium oval: an explicit `End` step, or a
 *     synthesized terminal one that RETURN steps and fall-through paths flow into.
 *   - Data structures are grouped in their own section, one rectangle per structure.
 */

import {
    ParsedDocument,
    ParsedFunction,
    ParsedStep,
    ParsedBranch,
    ParsedStructure,
    ParsedAttribute,
} from '../parse/ParsedTypes';

export interface FunctionChart {
    title: string;
    mermaid: string;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function generateMermaid(doc: ParsedDocument): FunctionChart[] {
    const charts: FunctionChart[] = [];

    // Data structure definitions are grouped into their own dedicated section,
    // rendered before the executable flow of any function.
    if (doc.structures.length > 0) {
        charts.push({
            title:   'Data Structures',
            mermaid: generateStructuresChart(doc.structures),
        });
    }

    for (const fn of doc.functions) {
        charts.push({
            title:   `${fn.name}(${fn.params})`,
            mermaid: generateFunctionChart(fn),
        });
    }

    return charts;
}

// ---------------------------------------------------------------------------
// Structure definitions section
//
// Data-structure definitions are grouped into their own section of the diagram,
// one rectangle per structure: the type name as a bold header above its
// attribute list, one line per attribute (see formatAttribute).
//
// Definitions are declarations, not control flow, so no edges connect them.
// They stack in the order the parser returns them (see ParsedDocument.structures).
// ---------------------------------------------------------------------------

/**
 * Node ID for a structure. Structure names come straight from the source and
 * may collide with Mermaid grammar keywords (a struct really can be named
 * `class`), so IDs are prefixed and the true name is carried by the node's
 * display label.
 */
function structId(name: string): string {
    return nodeId('struct', name);
}

/**
 * Format one attribute the way a structure definition writes it:
 * `- name (type: OtherStructure)`, `- items (Collection of type: X)`,
 * `- note (free text)`, or a bare `- name`.
 */
function formatAttribute(attr: ParsedAttribute): string {
    if (attr.structType) {
        const kind = attr.collection ? 'Collection of type' : 'type';
        return `- ${attr.name} (${kind}: ${attr.structType})`;
    }
    if (attr.note) { return `- ${attr.name} (${attr.note})`; }
    return `- ${attr.name}`;
}

/** One structure as a single flowchart rectangle: bold name over its attributes. */
function structNode(struct: ParsedStructure): string {
    const header = `<b>${wrapLabel(escLabel(struct.name))}</b>`;
    const attrs  = struct.attributes.map(a => wrapLabel(escLabel(formatAttribute(a))));
    const label  = [header, ...attrs].join('<br/>');
    return `    ${structId(struct.name)}["${label}"]`;
}

function generateStructuresChart(structures: ParsedStructure[]): string {
    return ['flowchart TD', ...structures.map(structNode)].join('\n');
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Produce a safe Mermaid node ID from arbitrary string parts. */
function nodeId(...parts: (string | number)[]): string {
    return parts.map(p => String(p).replace(/[^a-zA-Z0-9]/g, '_')).join('_');
}

/**
 * Convert a step path like "3" or "3.A.2" into a node ID under `fnPrefix`.
 * Numeric segments get an `s` prefix; letter segments pass through.
 */
function pathToId(fnPrefix: string, path: string): string {
    const parts = path.split('.').map(p => /^\d+$/.test(p) ? 's' + p : p);
    return nodeId(fnPrefix, ...parts);
}

/**
 * Escape text for use inside a Mermaid double-quoted label (`"..."`).
 * Converts characters that confuse either Mermaid or the HTML parser
 * to safe Mermaid named entities / neutral replacements.
 *
 * `<varName>` interpolation tokens are rewritten to `[varName]` so
 * Mermaid's HTML parser does not interpret them as tags. The identifier
 * pattern is strict — only word-and-dot sequences — so comparison
 * operators (`secret < minVal`) survive as real less-than / greater-than.
 * Remaining bare `<` and `>` are converted to HTML entities.
 */
function escLabel(text: string): string {
    return text
        .replace(/"/g,  '#quot;')
        .replace(/&/g,  '#amp;')
        .replace(/<([a-zA-Z_][a-zA-Z0-9_.]*)>/g, '[$1]')
        .replace(/</g,  '#lt;')
        .replace(/>/g,  '#gt;')
        .replace(/\{/g, '(')
        .replace(/\}/g, ')')
        .replace(/\r/g, '');
}

// ---------------------------------------------------------------------------
// Label wrapping
//
// Mermaid only breaks label text on whitespace, and only up to its
// `wrappingWidth` (see FlowchartPanel's mermaid.initialize). Pseudocode labels
// routinely exceed that — a DISPLAY string is a full sentence, and an
// identifier (`databaseConnectionStringForPrimaryReplica`) is a single
// unbreakable word. Left alone, one long word forces a node hundreds of pixels
// wide, so the chart is scaled down until its text is unreadable.
//
// Wrapping here rather than in CSS keeps node width deterministic: the emitted
// `<br/>` breaks bound every line to LABEL_WRAP_CHARS, so no node can be wider
// than that regardless of how the webview measures text.
// ---------------------------------------------------------------------------

/**
 * Maximum rendered characters per label line. Kept in step with the
 * `wrappingWidth` passed to mermaid.initialize (FlowchartPanel), which must be
 * wide enough to hold this many characters or Mermaid re-wraps on top of us.
 */
export const LABEL_WRAP_CHARS = 32;

/**
 * Split escaped text into units that each render as one character, so line
 * lengths are measured in rendered characters. escLabel emits Mermaid named
 * entities (`#quot;`), which are six source characters but one glyph — and
 * must never be split down the middle.
 */
function toCells(escaped: string): string[] {
    return escaped.match(/#(?:quot|amp|lt|gt);|[\s\S]/g) ?? [];
}

/** Break a word with no wrap opportunity (a long identifier) into max-width chunks. */
function hardSplit(word: string, max: number): string[] {
    const cells = toCells(word);
    if (cells.length <= max) { return [word]; }

    const parts: string[] = [];
    for (let i = 0; i < cells.length; i += max) {
        parts.push(cells.slice(i, i + max).join(''));
    }
    return parts;
}

/** Greedily fill lines of at most `max` rendered characters. */
function wrapLine(line: string, max: number): string[] {
    const lines: string[] = [];
    let current = '';

    for (const word of line.split(/\s+/)) {
        if (word === '') { continue; }

        for (const piece of hardSplit(word, max)) {
            if (current === '') {
                current = piece;
            } else if (toCells(current).length + 1 + toCells(piece).length <= max) {
                current += ' ' + piece;
            } else {
                lines.push(current);
                current = piece;
            }
        }
    }

    if (current !== '') { lines.push(current); }
    return lines;
}

/**
 * Wrap already-escaped label text for display in a node or on an edge.
 * Newlines in the source label are hard breaks and are always honoured.
 */
function wrapLabel(escaped: string, max: number = LABEL_WRAP_CHARS): string {
    return escaped
        .split('\n')
        .flatMap(line => wrapLine(line, max))
        .join('<br/>');
}

/** Mermaid node shape markup for a given step. */
function nodeMarkup(id: string, step: ParsedStep): string {
    const lbl = wrapLabel(escLabel(step.label));
    switch (step.type) {
        case 'decision': return `${id}{"${lbl}"}`;
        case 'end':      return `${id}(["${lbl}"])`;
        case 'call':     return `${id}[["${lbl}"]]`;
        default:         return `${id}["${lbl}"]`;
    }
}

/**
 * Infer the implicit "else" label when one branch is missing. Branch labels
 * often carry the technical condition after the keyword
 * (`YES (validGrade < 0)`), so the leading word decides the opposite.
 */
function inferElseLabel(existingLabels: string[]): string {
    if (existingLabels.length === 1) {
        const first = existingLabels[0].trim().toUpperCase().split(/\s+/)[0];
        if (first === 'YES') { return 'NO'; }
        if (first === 'NO')  { return 'YES'; }
    }
    return 'otherwise';
}

/** Whether a branch's last step terminates flow (REPEAT, RETURN, or End). */
function branchTerminates(branch: ParsedBranch): boolean {
    if (branch.steps.length === 0) { return false; }
    const last = branch.steps[branch.steps.length - 1];
    return last.type === 'repeat' || last.type === 'return' || last.type === 'end';
}

// ---------------------------------------------------------------------------
// REPEAT target resolution
//
// A repeat target may be an absolute step path ("2" or "2.A.2") or a bare
// step number whose step actually lives nested inside a
// branch ("4" from DefaultParser, whose step counter is global to the
// function while node IDs are path-based). Resolution order:
//   1. exact path match,
//   2. unique step-number match anywhere in the tree,
//   3. verbatim path-to-ID conversion (previous behaviour, last resort).
// ---------------------------------------------------------------------------

interface StepIdIndex {
    byPath: Map<string, string>;
    byNum:  Map<number, string[]>;
}

function indexStepIds(
    steps:      ParsedStep[],
    pathPrefix: string,
    fnPrefix:   string,
    index:      StepIdIndex,
): void {
    for (const step of steps) {
        const stepPath = pathPrefix ? `${pathPrefix}.${step.stepNum}` : `${step.stepNum}`;
        const stepId   = pathToId(fnPrefix, stepPath);
        index.byPath.set(stepPath, stepId);
        const ids = index.byNum.get(step.stepNum) ?? [];
        ids.push(stepId);
        index.byNum.set(step.stepNum, ids);
        for (const branch of step.branches ?? []) {
            indexStepIds(branch.steps, `${stepPath}.${branch.letter}`, fnPrefix, index);
        }
    }
}

function makeTargetResolver(fn: ParsedFunction, fnPrefix: string): (target: string) => string {
    const index: StepIdIndex = { byPath: new Map(), byNum: new Map() };
    indexStepIds(fn.steps, '', fnPrefix, index);

    return (target: string): string => {
        const exact = index.byPath.get(target);
        if (exact) { return exact; }

        if (/^\d+$/.test(target)) {
            const ids = index.byNum.get(parseInt(target, 10));
            if (ids && ids.length === 1) { return ids[0]; }
        }

        return pathToId(fnPrefix, target);
    };
}

// ---------------------------------------------------------------------------
// Chart generation
// ---------------------------------------------------------------------------

/**
 * Mutable state threaded through the recursive block/decision emitters: the
 * accumulating node definitions and edges, the function's node-ID prefix, the
 * REPEAT target resolver, and the single terminal End oval that every path
 * eventually flows into. `termUsed` records whether any edge reached that End,
 * so no orphan End is emitted when the source already ends in an explicit `End`.
 */
interface EmitContext {
    fnPrefix: string;
    defs: string[];
    edges: string[];
    resolveTarget: (target: string) => string;
    termId: string;
    termUsed: boolean;
}

/** Push an edge, recording when it lands on the terminal End oval. */
function pushEdge(ctx: EmitContext, edge: string, target: string): void {
    ctx.edges.push(edge);
    if (target === ctx.termId) { ctx.termUsed = true; }
}

function generateFunctionChart(fn: ParsedFunction): string {
    const fnPrefix = fn.name;
    const startId  = nodeId(fnPrefix, 'start');
    const termId   = nodeId(fnPrefix, 'end');

    const ctx: EmitContext = {
        fnPrefix,
        defs:  [`    ${startId}(["${wrapLabel(escLabel(`Start: ${fn.name}`))}"])`],
        edges: [],
        resolveTarget: makeTargetResolver(fn, fnPrefix),
        termId,
        termUsed: false,
    };

    // Emit the whole function body. Flow that runs off the end — the final
    // fall-through and every RETURN — is routed to a single terminal End oval
    // (exitId below), so every flowchart terminates on one.
    // An explicit `End` step renders its own oval and leaves the synthetic one
    // unused, in which case it is not emitted.
    emitBlock(ctx, fn.steps, '', startId, termId);

    if (ctx.termUsed) {
        ctx.defs.push(`    ${termId}(["End"])`);
    }

    return ['flowchart TD', ...ctx.defs, ...ctx.edges].join('\n');
}

/**
 * Emit node definitions and edges for a linear block of steps.
 *
 * @param ctx        - Shared emit state (defs, edges, prefix, resolver, terminal End)
 * @param steps      - Steps in this block (top-level or inside a branch)
 * @param pathPrefix - Step path prefix; "" at top level, "3.A" inside branch A of step 3
 * @param entryId    - Node that connects into the first step of this block, or
 *                     undefined when the caller already drew the entry edge (a
 *                     labelled edge from a decision diamond)
 * @param exitId     - Node that receives flow after the last non-terminating step
 */
function emitBlock(
    ctx: EmitContext,
    steps: ParsedStep[],
    pathPrefix: string,
    entryId: string | undefined,
    exitId: string | undefined,
): void {
    const { fnPrefix } = ctx;
    const pathOf = (n: number): string => (pathPrefix ? `${pathPrefix}.${n}` : `${n}`);
    const idOf   = (n: number): string => pathToId(fnPrefix, pathOf(n));

    if (steps.length === 0) {
        if (entryId && exitId) { pushEdge(ctx, `    ${entryId} --> ${exitId}`, exitId); }
        return;
    }

    // Declare every node in this block first so edges can refer to them
    // in any order.
    for (const step of steps) {
        ctx.defs.push(`    ${nodeMarkup(idOf(step.stepNum), step)}`);
    }

    // Connect entry → first step.
    if (entryId) {
        const firstId = idOf(steps[0].stepNum);
        pushEdge(ctx, `    ${entryId} --> ${firstId}`, firstId);
    }

    // Connect through each step.
    for (let i = 0; i < steps.length; i++) {
        const step   = steps[i];
        const stepId = idOf(step.stepNum);
        const next   = steps[i + 1];
        const nextId = next ? idOf(next.stepNum) : exitId;

        if (step.type === 'repeat') {
            if (step.repeatTarget) {
                const targetId = ctx.resolveTarget(step.repeatTarget);
                pushEdge(ctx, `    ${stepId} -. REPEAT .-> ${targetId}`, targetId);
            }
            // No fall-through after REPEAT.

        } else if (step.type === 'return') {
            // RETURN exits the function: route to the terminal End oval, never
            // to the following sibling step.
            pushEdge(ctx, `    ${stepId} --> ${ctx.termId}`, ctx.termId);

        } else if (step.type === 'end') {
            // Explicit End renders its own oval; no outgoing edges.

        } else if (step.type === 'decision' && step.branches) {
            emitDecisionEdges(ctx, step, stepId, pathOf(step.stepNum), nextId);

        } else if (nextId) {
            pushEdge(ctx, `    ${stepId} --> ${nextId}`, nextId);
        }
    }
}

/**
 * Emit branch edges for a decision step. Recurses into nested decisions via
 * emitBlock, which in turn calls back here for any decision sub-step.
 */
function emitDecisionEdges(
    ctx: EmitContext,
    step: ParsedStep,
    decisionId: string,
    decisionPath: string,
    fallthroughId: string | undefined,
): void {
    const { fnPrefix } = ctx;
    const branches = step.branches ?? [];

    for (const branch of branches) {
        const branchPath = `${decisionPath}.${branch.letter}`;
        const label      = wrapLabel(escLabel(branch.label));

        if (branch.steps.length === 0) {
            if (fallthroughId) {
                pushEdge(ctx, `    ${decisionId} -->|"${label}"| ${fallthroughId}`, fallthroughId);
            }
            continue;
        }

        // The diamond's edge into this branch is labelled with the case label,
        // connecting directly to the branch's first sub-step.
        const firstSubId = pathToId(fnPrefix, `${branchPath}.${branch.steps[0].stepNum}`);
        pushEdge(ctx, `    ${decisionId} -->|"${label}"| ${firstSubId}`, firstSubId);

        // Define + sequentially connect every sub-step inside this branch.
        // Pass no entryId — the labelled edge above already enters the block.
        emitBlock(ctx, branch.steps, branchPath, undefined, fallthroughId);
    }

    // Implicit else: with a single explicit branch, OR when every branch
    // terminates (REPEAT/RETURN/End) so none falls through, draw an
    // unmatched-case edge directly to the fall-through.
    const allTerminate  = branches.length > 0 && branches.every(branchTerminates);
    const needsImplicit = branches.length === 1 || (branches.length > 1 && allTerminate);

    if (needsImplicit && fallthroughId) {
        const elseLabel = wrapLabel(escLabel(inferElseLabel(branches.map(b => b.label))));
        pushEdge(ctx, `    ${decisionId} -->|"${elseLabel}"| ${fallthroughId}`, fallthroughId);
    }
}
