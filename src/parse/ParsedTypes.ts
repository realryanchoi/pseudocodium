/**
 * Shared types for pseudocode parsers.
 * Every parser, shipped or registered by another extension (see ../api.ts),
 * produces a ParsedDocument, which MermaidGenerator consumes.
 */

export interface ParsedDocument {
    functions: ParsedFunction[];
    /**
     * Custom data structures declared anywhere in the listing, already
     * dependency-ordered (a structure that references another appears after
     * the structure it depends on, as far as any cycles allow). Empty when
     * the listing declares none.
     */
    structures: ParsedStructure[];
}

export interface ParsedFunction {
    name: string;
    params: string;
    steps: ParsedStep[];
    /** Optional Description/Purpose documentation attached to this function. */
    doc?: ParsedDoc;
}

/**
 * A custom data structure (record/type) with named attributes.
 */
export interface ParsedStructure {
    name: string;
    attributes: ParsedAttribute[];
}

export interface ParsedAttribute {
    /** lower camelCase attribute name. */
    name: string;
    /**
     * Name of another structure when this attribute is itself a structure
     * type (rendered as `(type: OtherStructure)`) or a collection of one
     * (rendered as `(Collection of type: OtherStructure)`).
     */
    structType?: string;
    /**
     * True when the attribute is a collection (`Collection of type: X`).
     * The element type is in structType; it may name another structure or
     * a primitive (`Collection of type: string`).
     */
    collection?: boolean;
    /** Free-form descriptive note (rendered as `(note)`), when not a type. */
    note?: string;
}

/**
 * Parsed contents of a Description/Purpose doc block preceding a function.
 * Lines are preserved verbatim (minus the leading label) so the generator
 * can round-trip multi-line Argument(s)/Return Value sections.
 */
export interface ParsedDoc {
    purpose: string[];
    args: string[];
    returns: string[];
}

export type StepType =
    | 'declare' | 'assign' | 'display' | 'call' | 'return'
    | 'repeat'  | 'end'    | 'decision' | 'statement';

export interface ParsedStep {
    stepNum: number;
    type: StepType;
    label: string;
    /**
     * Set for type === 'repeat': the path to loop back to.
     * Top-level step: "3". Nested sub-step: "3.A.2" or deeper.
     */
    repeatTarget?: string;
    /** Set for type === 'decision': the branches under this decision */
    branches?: ParsedBranch[];
}

export interface ParsedBranch {
    /** Capital letter: A, B, C... */
    letter: string;
    /** The case label: YES, NO, or a descriptive string */
    label: string;
    steps: ParsedStep[];
}
