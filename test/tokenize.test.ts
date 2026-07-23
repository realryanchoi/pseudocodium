import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    cleanText,
    determineType,
    buildCommentStates,
    isInComment,
    extractTokens,
} from '../src/tokenize';
import { IndexInterface } from '../src/interfaces';

const INDEX: IndexInterface = {
    keyword: ['IF', 'WHILE', 'RETURN'],
    constant: ['TRUE', 'FALSE'],
};

// ---------------------------------------------------------------------------
// cleanText — blanks string contents, preserves length and line structure
// ---------------------------------------------------------------------------

test('cleanText blanks string literals but keeps them length-stable', () => {
    const src = 'DISPLAY "IF WHILE" done';
    const out = cleanText(src);
    assert.equal(out.length, src.length, 'length preserved so columns still line up');
    assert.ok(!out.includes('IF'), 'keywords inside the string are gone');
    assert.equal(out, 'DISPLAY ########## done'); // "IF WHILE" is 10 chars incl. quotes
});

test('cleanText preserves newlines inside a multi-line string', () => {
    const src = 'a "one\ntwo" b';
    const out = cleanText(src);
    assert.equal(out, 'a ####\n#### b'); // "one → 4 #, two" → 4 #, newline preserved
    assert.equal(out.split('\n').length, 2, 'line count unchanged');
});

test('cleanText treats an escaped quote as still inside the string', () => {
    const src = '"a\\"b" IF';
    const out = cleanText(src);
    // The whole quoted run (including the escaped quote) is blanked; IF survives.
    assert.ok(out.endsWith(' IF'));
    assert.ok(!out.slice(0, out.indexOf(' IF')).includes('"'));
});

// ---------------------------------------------------------------------------
// determineType — first matching bucket wins; unknown → -1
// ---------------------------------------------------------------------------

test('determineType maps words to their legend code, -1 for unknown', () => {
    // Codes come from the global tokenTypes legend, not the index key order:
    // keyword→0, constant→3 (see src/tokenTypes.ts).
    assert.equal(determineType('IF', INDEX), 0);
    assert.equal(determineType('TRUE', INDEX), 3);
    assert.equal(determineType('nope', INDEX), -1);
    assert.equal(determineType('if', INDEX), -1);      // case-sensitive
});

// ---------------------------------------------------------------------------
// buildCommentStates / isInComment
// ---------------------------------------------------------------------------

test('line comment marks everything from // onward', () => {
    const lines = ['IF x // WHILE here'];
    const states = buildCommentStates(lines);
    assert.equal(isInComment(0, 0, states), false);           // IF
    assert.equal(isInComment(0, lines[0].indexOf('//'), states), true);
    assert.equal(isInComment(0, lines[0].indexOf('WHILE'), states), true);
});

test('block comment spanning multiple lines marks the interior', () => {
    const lines = ['a /* IF', 'WHILE', 'b */ RETURN'];
    const states = buildCommentStates(lines);
    assert.equal(isInComment(0, 0, states), false);            // a
    assert.equal(isInComment(0, lines[0].indexOf('IF'), states), true);
    assert.equal(isInComment(1, 0, states), true);             // WHILE (carried-over)
    assert.equal(isInComment(2, 0, states), true);             // b (still in block)
    assert.equal(isInComment(2, lines[2].indexOf('RETURN'), states), false); // after */
});

test('inline block comment marks only its own span', () => {
    const lines = ['IF /* WHILE */ RETURN'];
    const states = buildCommentStates(lines);
    assert.equal(isInComment(0, 0, states), false);            // IF
    assert.equal(isInComment(0, lines[0].indexOf('WHILE'), states), true);
    assert.equal(isInComment(0, lines[0].indexOf('RETURN'), states), false);
});

// ---------------------------------------------------------------------------
// extractTokens — end to end over cleaned text
// ---------------------------------------------------------------------------

test('extractTokens finds known keywords with correct positions and types', () => {
    const tokens = extractTokens('IF TRUE', INDEX);
    assert.deepEqual(tokens, [
        { line: 0, startCharacter: 0, length: 2, type: 0 }, // IF → keyword
        { line: 0, startCharacter: 3, length: 4, type: 3 }, // TRUE → constant
    ]);
});

test('extractTokens ignores keywords inside comments', () => {
    const tokens = extractTokens('IF x // WHILE', INDEX);
    assert.deepEqual(tokens.map(t => t.startCharacter), [0], 'only IF, not WHILE');
});

test('extractTokens skips unknown identifiers and substrings', () => {
    // IFF and WHILELOOP are not exact matches; only the standalone RETURN counts.
    const tokens = extractTokens('IFF WHILELOOP RETURN', INDEX);
    assert.equal(tokens.length, 1);
    assert.equal(tokens[0].type, 0);
    assert.equal(tokens[0].startCharacter, 'IFF WHILELOOP '.length);
});

test('extractTokens spans multiple lines with correct line indices', () => {
    const tokens = extractTokens('IF\nWHILE', INDEX);
    assert.deepEqual(tokens.map(t => [t.line, t.startCharacter]), [[0, 0], [1, 0]]);
});
