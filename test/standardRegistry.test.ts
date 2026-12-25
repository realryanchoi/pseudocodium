import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fsp } from 'fs';
import * as os from 'os';
import * as path from 'path';

import { StandardRegistry } from '../src/standard/StandardRegistry';
import { registerParser, resolveParser } from '../src/standard/parsers';
import { parseDirectives } from '../src/FileDirectiveParser';

/** Absolute path to the extension's bundled standards dir (repo-root `standards/`). */
const BUNDLED_STANDARDS = path.join(__dirname, '..', '..', 'standards');

async function loadBundled(): Promise<StandardRegistry> {
    const reg = new StandardRegistry();
    await reg.load([BUNDLED_STANDARDS]);
    return reg;
}

/** Write standard JSON files into a fresh temp dir; returns the dir path. */
async function writeStandards(files: Record<string, unknown>): Promise<string> {
    const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'pseudo-standards-'));
    for (const [name, body] of Object.entries(files)) {
        await fsp.writeFile(path.join(dir, name), JSON.stringify(body));
    }
    return dir;
}

// ---------------------------------------------------------------------------
// Bundled standards
// ---------------------------------------------------------------------------

test('every bundled standard is complete: description, keywords, resolvable parser', async () => {
    const reg = await loadBundled();
    for (const name of reg.names()) {
        const standard = reg.resolve(name)!;
        assert.ok(standard.description.length > 0, `${name} has a description`);
        assert.ok((standard.highlight.keyword ?? []).length > 0, `${name} has keywords`);
        const parse = resolveParser(standard.flowchart?.parser);
        assert.equal(typeof parse, 'function', `${name} binds a shipped parser`);
    }
});

test('the built-in standards are present', async () => {
    const reg = await loadBundled();
    for (const name of ['default', 'generic']) {
        assert.ok(reg.resolve(name), `${name} is loaded`);
    }
});

test('resolve is case-insensitive and rejects unknown names', async () => {
    const reg = await loadBundled();
    assert.equal(reg.resolve('Default')!.name, 'default');
    assert.equal(reg.resolve('generic')!.name, 'generic');
    assert.equal(reg.resolve('nope'), undefined);
});

test('each built-in standard binds a parser that handles its own dialect', async () => {
    const reg = await loadBundled();

    const defParse = resolveParser(reg.resolve('default')!.flowchart?.parser)!;
    const defDoc = defParse('function greet(name) do\n    print name\nend\n');
    assert.equal(defDoc.functions.length, 1);
    assert.equal(defDoc.functions[0].name, 'greet');

    // generic reuses the default parser
    const genParse = resolveParser(reg.resolve('generic')!.flowchart?.parser)!;
    const genDoc = genParse('function f() do\nreturn 1\nend\n');
    assert.equal(genDoc.functions.length, 1);
});

// ---------------------------------------------------------------------------
// Layering, overlay, inheritance
// ---------------------------------------------------------------------------

test('later source directories override earlier ones by name', async () => {
    const base = await writeStandards({
        'x.json': { name: 'x', description: 'base', highlight: { keyword: ['A'] } },
    });
    const over = await writeStandards({
        'x.json': { name: 'x', description: 'override', highlight: { keyword: ['B'] } },
    });
    const reg = new StandardRegistry();
    await reg.load([base, over]);
    assert.equal(reg.resolve('x')!.description, 'override');
});

test('overlay is applied independently of directive resolution', async () => {
    const reg = await loadBundled();
    assert.equal(reg.overlay(), undefined);
    reg.setOverlay({ name: 'custom', description: 'c', highlight: { keyword: ['MYWORD'] } });
    assert.deepEqual(reg.overlay()!.highlight.keyword, ['MYWORD']);
    // Overlay does not become directive-resolvable.
    assert.equal(reg.resolve('custom'), undefined);
});

test('extends deep-merges parent then child (child wins)', async () => {
    const dir = await writeStandards({
        'parent.json': { name: 'parent', description: 'p', highlight: { keyword: ['A'] }, flowchart: { parser: 'default' } },
        'child.json':  { name: 'child', extends: 'parent', description: 'c', highlight: { keyword: ['B'] } },
    });
    const reg = new StandardRegistry();
    await reg.load([dir]);
    const child = reg.resolve('child')!;
    assert.deepEqual(child.highlight.keyword, ['A', 'B']);
    // Child inherits the parent's flowchart binding.
    assert.equal(child.flowchart?.parser, 'default');
});

test('inheritance cycles are broken, not fatal', async () => {
    const dir = await writeStandards({
        'a.json': { name: 'a', extends: 'b', highlight: { keyword: ['A'] } },
        'b.json': { name: 'b', extends: 'a', highlight: { keyword: ['B'] } },
    });
    const reg = new StandardRegistry();
    await reg.load([dir]);
    const a = reg.resolve('a');
    assert.ok(a, 'resolves without throwing');
    assert.ok((a!.highlight.keyword ?? []).length > 0);
});

test('malformed and non-JSON files are skipped, valid ones still load', async () => {
    const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'pseudo-standards-'));
    await fsp.writeFile(path.join(dir, 'good.json'), JSON.stringify({ name: 'good', description: 'g', highlight: { keyword: ['A'] } }));
    await fsp.writeFile(path.join(dir, 'bad.json'), '{ not valid json');
    await fsp.writeFile(path.join(dir, 'notes.txt'), 'ignored');
    const reg = new StandardRegistry();
    await reg.load([dir]);
    assert.ok(reg.resolve('good'));
    assert.equal(reg.names().length, 1);
});

test('a missing standards directory contributes nothing (no throw)', async () => {
    const reg = new StandardRegistry();
    await reg.load([path.join(os.tmpdir(), 'pseudo-does-not-exist-xyz')]);
    assert.deepEqual(reg.names(), []);
});

// ---------------------------------------------------------------------------
// Standards and parsers registered by other extensions
// ---------------------------------------------------------------------------

test('a registered standard resolves, survives a reload, and can be removed', async () => {
    const reg = await loadBundled();
    const unregister = reg.register({ name: 'Mine', description: 'm', highlight: { keyword: ['A'] } });
    assert.equal(reg.resolve('mine')!.name, 'Mine');

    await reg.load([BUNDLED_STANDARDS]);
    assert.ok(reg.resolve('mine'), 'still there after a reload');
    assert.ok(reg.names().includes('mine'));

    unregister();
    assert.equal(reg.resolve('mine'), undefined);
});

test('a standard file wins over a registered standard of the same name', async () => {
    const dir = await writeStandards({
        'mine.json': { name: 'mine', description: 'file', highlight: { keyword: ['B'] } },
    });
    const reg = new StandardRegistry();
    reg.register({ name: 'mine', description: 'registered', highlight: { keyword: ['A'] } });
    await reg.load([dir]);
    assert.equal(reg.resolve('mine')!.description, 'file');
    assert.deepEqual(reg.names(), ['mine']);
});

test('a standard file can extend a registered standard', async () => {
    const dir = await writeStandards({
        'child.json': { name: 'child', extends: 'mine', highlight: { keyword: ['B'] } },
    });
    const reg = new StandardRegistry();
    reg.register({ name: 'mine', description: 'm', highlight: { keyword: ['A'] } });
    await reg.load([dir]);
    assert.deepEqual(reg.resolve('child')!.highlight.keyword, ['A', 'B']);
});

test('registering a nameless or duplicate standard throws', () => {
    const reg = new StandardRegistry();
    assert.throws(() => reg.register({ name: ' ', description: '', highlight: {} }));
    reg.register({ name: 'mine', description: '', highlight: {} });
    assert.throws(() => reg.register({ name: 'MINE', description: '', highlight: {} }));
});

test('a registered parser resolves by name until removed; taken names throw', () => {
    const parse = () => ({ functions: [], structures: [] });
    const unregister = registerParser('Mine', parse);
    assert.equal(resolveParser('mine'), parse);
    assert.throws(() => registerParser('mine', parse));
    assert.throws(() => registerParser('default', parse));

    unregister();
    assert.equal(resolveParser('mine'), undefined);
});

// ---------------------------------------------------------------------------
// Directive parsing (unchanged contract, kept here for coverage)
// ---------------------------------------------------------------------------

test('parseDirectives accepts any @name (validated later against the registry)', () => {
    assert.equal(parseDirectives('@generic\n').standard, 'generic');
    assert.equal(parseDirectives('@my-custom_std2\n').standard, 'my-custom_std2');
    assert.equal(parseDirectives('no directive here\n').standard, undefined);
    assert.equal(parseDirectives('  @generic\n').standard, undefined);
    assert.equal(parseDirectives('@generic extra\n').standard, undefined);
});

test('last directive wins within the scanned header lines', () => {
    assert.equal(parseDirectives('@generic\n@default\n').standard, 'default');
});

test('directives beyond the header window are ignored', () => {
    const text = '\n\n\n\n\n@generic\n'; // line 6, window is 5
    assert.equal(parseDirectives(text).standard, undefined);
});
