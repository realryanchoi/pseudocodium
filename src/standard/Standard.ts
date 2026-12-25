/**
 * A pseudocode **standard** — a user-authorable dialect selected by a file's
 * `@<name>` directive. Standards are data (JSON on disk), not compiled-in code,
 * so anyone can define their own; the built-in `default`/`generic` standards
 * ship as `standards/*.json` using this exact shape.
 *
 * A standard defines *what a notation is* (its vocabulary and flowchart
 * structure). It does not define how it looks — the colours of each token type
 * come from the user's theme. See docs/standard-system.md for the full design
 * and rule vocabulary.
 */

import type { IndexInterface } from '../interfaces';

/**
 * Data-driven flowchart parsing rules. Consumed by the configurable parser
 * (bind-by-name via {@link StandardFlowchart.parser} is the alternative). The
 * fields here are the target vocabulary; the configurable parser that reads
 * them lands in a later phase, so standards may already carry the block.
 */
export interface FlowchartRules {
    /** How a decision step is recognised. */
    decision?: { starters?: string[]; endsWith?: string };
    /** Ordered statement classifiers; first `match` (a regex source) wins. */
    statements?: Array<{ match: string; shape: string }>;
    /** Step/branch numbering scheme. */
    numbering?: 'dotted' | 'none';
    /** Loop-back marker; the capture group names the target step. */
    repeat?: { match: string };
    /** Function-header matcher capturing `name` and `params`. */
    functionHeader?: { match: string };
}

/** How a standard produces flowcharts: reuse a shipped parser, or supply rules. */
export interface StandardFlowchart {
    /** Bind to a shipped or registered parser by name (mutually exclusive with `rules`). */
    parser?: string;
    /** Data-driven rules for the configurable parser. */
    rules?: FlowchartRules;
}

/** A resolved pseudocode standard. */
export interface Standard {
    /** Directive name, e.g. `"generic"`. Matched case-insensitively. */
    name: string;
    /** One-line human-readable description. */
    description: string;
    /** Optional parent standard to inherit from (deep-merged; child wins). */
    extends?: string | null;
    /**
     * Semantic-highlight words grouped by token type. Same shape as
     * {@link IndexInterface}; only token types present in the semantic legend
     * (see tokenTypes.ts) produce visible highlighting.
     */
    highlight: IndexInterface;
    /** Flowchart parsing selection. Absent → this standard renders no flowchart. */
    flowchart?: StandardFlowchart;
}
