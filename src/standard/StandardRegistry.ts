/**
 * Loads and resolves pseudocode standards from disk. A file selects its
 * standard with a `@<name>` directive; this registry turns that name into a
 * {@link Standard}.
 *
 * Sources are layered, lowest to highest priority:
 *   1. bundled   — shipped with the extension (`<ext>/standards`)
 *   2. global    — the user's `~/.pseudocodium/standards`
 *   3. workspace — `<workspace>/.pseudocodium/standards`
 * A user file named after a bundled standard replaces it, so a standard can be
 * retuned locally without forking. Standards registered by other extensions
 * ({@link register}) sit below all three: a file of the same name wins.
 *
 * {@link load} reads every source once (async); afterwards {@link resolve} is a
 * synchronous in-memory lookup, matching how the semantic provider and the
 * flowchart panel query standards on each request. Missing or malformed files
 * are skipped — loading never throws.
 */

import { promises as fsp } from 'fs';
import * as path from 'path';
import type { Standard } from './Standard';
import type { IndexInterface } from '../interfaces';
import { mergeIndexes } from '../Config';

export class StandardRegistry {
    /** Standards by lowercased name, already layered (later sources win). */
    private _standards = new Map<string, Standard>();

    /** Standards registered by other extensions; survives {@link load}. */
    private _registered = new Map<string, Standard>();

    /**
     * Always-applied overlay, merged on top of every file's standard regardless
     * of directive. Holds the legacy `.pseudoconfig` custom keywords, modelled
     * as an ordinary standard so there is a single highlight path.
     */
    private _overlay: Standard | undefined;

    /** Set (or clear) the always-applied overlay standard. */
    setOverlay(standard: Standard | undefined): void {
        this._overlay = standard;
    }

    /** The always-applied overlay standard, if any. */
    overlay(): Standard | undefined {
        return this._overlay;
    }

    /**
     * Load standards from the given directories, lowest → highest priority.
     * Replaces any previously loaded standards, but keeps registered ones.
     * Missing dirs and malformed files are skipped.
     */
    async load(dirs: string[]): Promise<void> {
        this._standards.clear();
        for (const dir of dirs) {
            for (const standard of await readStandardDir(dir)) {
                this._standards.set(standard.name.toLowerCase(), standard);
            }
        }
    }

    /**
     * Add a standard from another extension. Returns a function that removes
     * it again. Throws if the standard is unusable or its name is taken by
     * another registered standard.
     */
    register(standard: Standard): () => void {
        const normalised = normaliseStandard(standard, '');
        if (!normalised || !normalised.name) { throw new Error('A standard needs a name.'); }

        const key = normalised.name.toLowerCase();
        if (this._registered.has(key)) {
            throw new Error(`Standard "${normalised.name}" is already registered.`);
        }
        this._registered.set(key, normalised);
        return () => {
            if (this._registered.get(key) === normalised) { this._registered.delete(key); }
        };
    }

    /** All known standard names (lowercased): files in load order, then registered. */
    names(): string[] {
        return [...new Set([...this._standards.keys(), ...this._registered.keys()])];
    }

    private _get(name: string): Standard | undefined {
        const key = name.toLowerCase();
        return this._standards.get(key) ?? this._registered.get(key);
    }

    /**
     * Resolve a standard by name (case-insensitive), applying `extends`
     * inheritance (child overrides ancestors). Returns `undefined` for an
     * unknown name. Inheritance cycles are broken — each ancestor is merged at
     * most once.
     */
    resolve(name: string): Standard | undefined {
        // Walk the inheritance chain child → … → root, stopping on a cycle.
        const chain: Standard[] = [];
        const seen = new Set<string>();
        let cur: Standard | undefined = this._get(name);
        if (!cur) { return undefined; }
        while (cur && !seen.has(cur.name.toLowerCase())) {
            seen.add(cur.name.toLowerCase());
            chain.push(cur);
            cur = cur.extends ? this._get(cur.extends) : undefined;
        }

        // Merge root → child so the most-derived standard wins.
        return chain.reverse().reduce((base, over) => mergeStandards(base, over));
    }
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Deep-merge `over` onto `base`: unioned highlight words, child's flowchart. */
function mergeStandards(base: Standard, over: Standard): Standard {
    return {
        name:        over.name,
        description: over.description || base.description,
        extends:     over.extends ?? null,
        highlight:   mergeIndexes(base.highlight ?? {}, over.highlight ?? {}),
        flowchart:   over.flowchart ?? base.flowchart,
    };
}

/** Read and normalise every `*.json` standard in a directory. Never throws. */
async function readStandardDir(dir: string): Promise<Standard[]> {
    let entries: string[];
    try {
        entries = await fsp.readdir(dir);
    } catch {
        return []; // missing/unreadable dir — nothing to contribute
    }

    const standards: Standard[] = [];
    for (const entry of entries) {
        if (!entry.toLowerCase().endsWith('.json')) { continue; }
        try {
            const raw    = await fsp.readFile(path.join(dir, entry), 'utf8');
            const parsed = JSON.parse(raw) as Partial<Standard>;
            const std    = normaliseStandard(parsed, path.basename(entry, '.json'));
            if (std) { standards.push(std); }
        } catch {
            // Malformed JSON or read error — skip this file, keep the rest.
        }
    }
    return standards;
}

/** Coerce a parsed JSON object into a valid Standard, or `undefined` if unusable. */
function normaliseStandard(parsed: Partial<Standard>, fallbackName: string): Standard | undefined {
    if (!parsed || typeof parsed !== 'object') { return undefined; }

    const name =
        typeof parsed.name === 'string' && parsed.name.trim().length > 0
            ? parsed.name.trim()
            : fallbackName;

    return {
        name,
        description: typeof parsed.description === 'string' ? parsed.description : '',
        extends:     typeof parsed.extends === 'string' ? parsed.extends : null,
        highlight:   isIndex(parsed.highlight) ? parsed.highlight : {},
        flowchart:
            parsed.flowchart && typeof parsed.flowchart === 'object'
                ? parsed.flowchart
                : undefined,
    };
}

/** Whether a value is a valid highlight map: `{ [tokenType]: string[] }`. */
function isIndex(value: unknown): value is IndexInterface {
    if (!value || typeof value !== 'object') { return false; }
    return Object.values(value as Record<string, unknown>).every(
        v => Array.isArray(v) && v.every(w => typeof w === 'string'),
    );
}
