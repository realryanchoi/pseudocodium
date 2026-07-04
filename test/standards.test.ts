import { test } from 'node:test';
import assert from 'node:assert/strict';

import { STANDARDS, resolveStandard } from '../src/standards';
import { parseDirectives } from '../src/FileDirectiveParser';

test('every registered standard is complete: keywords and a parser', () => {
    for (const [name, std] of Object.entries(STANDARDS)) {
        assert.ok(std.description.length > 0, `${name} has a description`);
        assert.ok((std.keywords.keyword ?? []).length > 0, `${name} has keywords`);
        assert.equal(typeof std.parse, 'function', `${name} has a parser`);
    }
});

test('resolveStandard is case-insensitive and rejects unknown names', () => {
    assert.equal(resolveStandard('APS145'), STANDARDS.aps145);
    assert.equal(resolveStandard('Default'), STANDARDS.default);
    assert.equal(resolveStandard('generic'), STANDARDS.generic);
    assert.equal(resolveStandard('nope'), undefined);
});

test('parseDirectives accepts any @name (validated later against the registry)', () => {
    assert.equal(parseDirectives('@aps145\n').standard, 'aps145');
    assert.equal(parseDirectives('@my-custom_std2\n').standard, 'my-custom_std2');
    assert.equal(parseDirectives('no directive here\n').standard, undefined);
    // Indented or trailing-content lines are not directives
    assert.equal(parseDirectives('  @aps145\n').standard, undefined);
    assert.equal(parseDirectives('@aps145 extra\n').standard, undefined);
});

test('last directive wins within the scanned header lines', () => {
    assert.equal(parseDirectives('@aps145\n@default\n').standard, 'default');
});

test('directives beyond the header window are ignored', () => {
    const text = '\n\n\n\n\n@aps145\n'; // line 6, window is 5
    assert.equal(parseDirectives(text).standard, undefined);
});

test('each built-in parser handles a document in its own dialect', () => {
    const apsDoc = STANDARDS.aps145.parse('Main ()\n1. DISPLAY: "hi"\n2. End\n');
    assert.equal(apsDoc.functions.length, 1);
    assert.equal(apsDoc.functions[0].name, 'Main');

    const defDoc = STANDARDS.default.parse('function greet(name) do\n    print name\nend\n');
    assert.equal(defDoc.functions.length, 1);
    assert.equal(defDoc.functions[0].name, 'greet');

    // generic reuses the default parser
    const genDoc = STANDARDS.generic.parse('function f() do\nreturn 1\nend\n');
    assert.equal(genDoc.functions.length, 1);
});
