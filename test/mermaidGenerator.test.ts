import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { ParsedDocument, ParsedStep, ParsedStructure } from '../src/parse/ParsedTypes';
import { parseDefaultDocument } from '../src/parse/DefaultParser';
import { generateMermaid, LABEL_WRAP_CHARS } from '../src/render/MermaidGenerator';

// The shipped `default` parser produces neither data structures nor explicit
// End steps and step paths, so those documents are built by hand here.

/** A document holding one parameterless function, plus optional structures. */
function docOf(name: string, steps: ParsedStep[], structures: ParsedStructure[] = []): ParsedDocument {
    return { functions: [{ name, params: '', steps }], structures };
}

const end = (stepNum: number): ParsedStep => ({ stepNum, type: 'end', label: 'End' });
const display = (stepNum: number, text: string): ParsedStep =>
    ({ stepNum, type: 'display', label: `DISPLAY: ${text}` });
const repeat = (stepNum: number, repeatTarget: string): ParsedStep =>
    ({ stepNum, type: 'repeat', label: `REPEAT: from Step #${repeatTarget}`, repeatTarget });

/** Chart text with display-only line breaks flattened back to spaces. */
function unwrapped(mermaid: string): string {
    return mermaid.replace(/<br\/>/g, ' ');
}

/** Rendered length of a label line: a Mermaid named entity is one glyph. */
function renderedLength(line: string): number {
    return (line.match(/#(?:quot|amp|lt|gt);|[\s\S]/g) ?? []).length;
}

/** Every label line in the chart, split on the <br/> breaks the generator emits. */
function labelLines(mermaid: string): string[] {
    const labels = [...mermaid.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(m => m[1]);
    return labels.flatMap(l => l.split('<br/>')).map(l => l.replace(/<\/?b>/g, ''));
}

/** Every `-. REPEAT .->` edge must point at a node that is defined in the chart. */
function assertRepeatEdgesResolve(mermaid: string): void {
    const defined = new Set(
        [...mermaid.matchAll(/^\s*([A-Za-z0-9_]+)[\[({]/gm)].map(m => m[1]),
    );
    const targets = [...mermaid.matchAll(/-\. REPEAT \.->\s*([A-Za-z0-9_]+)/g)].map(m => m[1]);
    assert.ok(targets.length > 0, 'expected at least one REPEAT edge');
    for (const t of targets) {
        assert.ok(defined.has(t), `REPEAT edge targets undefined node ${t}\n${mermaid}`);
    }
}

test('structures render as a dedicated first chart, before any function', () => {
    const doc = docOf('Main', [display(1, '"hi"'), end(2)], [
        { name: 'NameInfo', attributes: [{ name: 'firstName' }, { name: 'lastName' }] },
        { name: 'Student', attributes: [{ name: 'name', structType: 'NameInfo' }] },
    ]);
    const charts = generateMermaid(doc);
    assert.equal(charts[0].title, 'Data Structures');
    assert.equal(charts[1].title, 'Main()');
});

test('each structure becomes a rectangle listing its attributes', () => {
    const doc = docOf('Main', [end(1)], [
        { name: 'NameInfo', attributes: [{ name: 'firstName' }] },
        { name: 'Student', attributes: [{ name: 'name', structType: 'NameInfo' }] },
    ]);
    const structChart = generateMermaid(doc)[0].mermaid;
    // One rectangle per structure in a dedicated flowchart section.
    assert.ok(structChart.startsWith('flowchart TD'));
    assert.ok(structChart.includes('struct_NameInfo["<b>NameInfo</b><br/>- firstName"]'));
    assert.ok(structChart.includes('struct_Student["<b>Student</b><br/>- name (type: NameInfo)"]'));
    // Definitions are declarations, not control flow — no edges between them.
    assert.ok(!structChart.includes('-->'));
    assert.ok(!structChart.includes('*--'));
});

test('a self-referential structure renders as a rectangle rather than failing', () => {
    const doc = docOf('Main', [end(1)], [
        { name: 'Node', attributes: [{ name: 'value' }, { name: 'next', structType: 'Node' }] },
    ]);
    const structChart = generateMermaid(doc)[0].mermaid;
    // The self-reference lives in the box text; there is no self-edge to draw.
    assert.ok(structChart.includes('struct_Node["<b>Node</b><br/>- value<br/>- next (type: Node)"]'));
    assert.ok(!structChart.includes('*--'));
});

test('a structure named after a Mermaid keyword stays safe, and notes are escaped', () => {
    // A structure really can be named `class` (a Mermaid keyword), and a note
    // really can contain quotes and angle brackets.
    const doc = docOf('Main', [end(1)], [{
        name: 'class',
        attributes: [
            { name: 'unit', note: 'measurement, ex: "grams"' },
            { name: 'limit', note: 'must be < 10' },
        ],
    }]);
    const structChart = generateMermaid(doc)[0].mermaid;
    // Prefixed ID keeps the keyword out of the grammar; the label keeps the name.
    assert.ok(structChart.includes('struct_class["<b>class</b>'));
    // Quotes and angle brackets are escaped so they cannot break the label.
    assert.ok(structChart.includes('#quot;grams#quot;'));
    assert.ok(structChart.includes('must be #lt; 10'));
});

test('nested while loops loop back to the nested decision node (issue #3)', () => {
    const doc = parseDefaultDocument(`
function nestedLoops(n) do
    set i = 0
    while i < n do
        set j = 0
        while j < n do
            print j
            set j = j + 1
        end
        set i = i + 1
    end
    return
end
`);
    const chart = generateMermaid(doc)[0].mermaid;
    assertRepeatEdgesResolve(chart);
    // Inner loop's back-edge must point at the inner (path-based) node,
    // not a phantom top-level step ID.
    assert.ok(chart.includes('-. REPEAT .-> nestedLoops_s2_A_s4'));
    assert.ok(!chart.includes('.-> nestedLoops_s4\n'));
});

test('while inside an if loops back to the nested decision node (issue #3)', () => {
    const doc = parseDefaultDocument(`
function loopInIf(n) do
    if n > 0 then
        while n > 0 do
            print n
            set n = n - 1
        end
    end
    return
end
`);
    const chart = generateMermaid(doc)[0].mermaid;
    assertRepeatEdgesResolve(chart);
});

test('nested REPEAT with absolute path target resolves (issue #3)', () => {
    const doc = docOf('main', [
        { stepNum: 1, type: 'declare', label: 'DECLARE: counter' },
        {
            stepNum: 2, type: 'decision', label: 'Keep processing?', branches: [
                {
                    letter: 'A', label: 'YES', steps: [
                        { stepNum: 1, type: 'assign', label: 'ASSIGN: x = 0' },
                        {
                            stepNum: 2, type: 'decision', label: 'Is x < 5?', branches: [
                                { letter: 'A', label: 'YES', steps: [display(1, '<x>'), repeat(2, '2.A.2')] },
                            ],
                        },
                        repeat(3, '2'),
                    ],
                },
                { letter: 'B', label: 'NO', steps: [end(1)] },
            ],
        },
    ]);
    const chart = generateMermaid(doc)[0].mermaid;
    assertRepeatEdgesResolve(chart);
    assert.ok(chart.includes('-. REPEAT .-> main_s2_A_s2'));
    assert.ok(chart.includes('-. REPEAT .-> main_s2'));
});

test('a collection attribute is shown verbatim in the structure rectangle (issue #6)', () => {
    const doc = docOf('Main', [end(1)], [
        { name: 'Student', attributes: [{ name: 'studentID' }] },
        { name: 'ClassRoster', attributes: [{ name: 'students', structType: 'Student', collection: true }] },
    ]);
    const structChart = generateMermaid(doc)[0].mermaid;
    // Long attributes are wrapped for display, so compare with breaks flattened:
    // the point of issue #6 is that no part of the text is dropped or mangled.
    assert.ok(unwrapped(structChart).includes(
        'struct_ClassRoster["<b>ClassRoster</b> - students (Collection of type: Student)"]',
    ));
    // Boxes keep the order the parser gave them.
    const studentIdx = structChart.indexOf('struct_Student[');
    const rosterIdx  = structChart.indexOf('struct_ClassRoster[');
    assert.ok(studentIdx > -1 && rosterIdx > studentIdx);
});

test('a function ending in RETURN is given a terminal End oval', () => {
    const doc = docOf('GetValidGrade', [
        display(1, '"Enter a grade:"'),
        { stepNum: 2, type: 'assign', label: 'ASSIGN: grade = <user input>' },
        { stepNum: 3, type: 'return', label: 'RETURN grade' },
    ]);
    const chart = generateMermaid(doc)[0].mermaid;
    // A single synthesized End stadium, reached by the RETURN step.
    assert.ok(chart.includes('GetValidGrade_end(["End"])'));
    assert.ok(chart.includes('GetValidGrade_s3 --> GetValidGrade_end'));
});

test('an explicit End step is the sole terminator; no synthetic End is added', () => {
    const doc = docOf('Main', [display(1, '"hi"'), end(2)]);
    const chart = generateMermaid(doc)[0].mermaid;
    assert.ok(chart.includes('Main_s2(["End"])'));
    assert.ok(!chart.includes('Main_end('));
});

test('no structures -> no Data Structures chart', () => {
    const doc = docOf('Main', [display(1, '"hi"'), end(2)]);
    const charts = generateMermaid(doc);
    assert.ok(!charts.some(c => c.title === 'Data Structures'));
});

// ---------------------------------------------------------------------------
// Label wrapping
//
// Mermaid only breaks labels on whitespace, so a long sentence or a single
// long identifier would otherwise force a node wide enough that the whole
// chart is scaled down to illegibility in the preview panel.
// ---------------------------------------------------------------------------

test('a long label is wrapped so no line exceeds the wrap width', () => {
    const doc = docOf('Main', [
        display(1, '"The operation completed successfully and the record was written to the primary replica."'),
        end(2),
    ]);
    const chart = generateMermaid(doc)[0].mermaid;

    for (const line of labelLines(chart)) {
        assert.ok(
            renderedLength(line) <= LABEL_WRAP_CHARS,
            `label line exceeds ${LABEL_WRAP_CHARS} chars: ${JSON.stringify(line)}`,
        );
    }
    // Wrapping is display-only: every word survives.
    assert.ok(unwrapped(chart).includes(
        'DISPLAY: #quot;The operation completed successfully and the record was written to the primary replica.#quot;',
    ));
});

test('a word with no wrap opportunity is broken rather than widening the node', () => {
    const doc = docOf('Main', [
        {
            stepNum: 1, type: 'declare',
            label: 'DECLARE:\naVeryLongVariableNameThatCannotBeWrappedAnywhereBecauseItHasNoSpaces',
        },
        end(2),
    ]);
    const chart = generateMermaid(doc)[0].mermaid;

    for (const line of labelLines(chart)) {
        assert.ok(
            renderedLength(line) <= LABEL_WRAP_CHARS,
            `label line exceeds ${LABEL_WRAP_CHARS} chars: ${JSON.stringify(line)}`,
        );
    }
    // The identifier is split across lines, but no character is lost.
    assert.ok(
        unwrapped(chart).replace(/ /g, '')
            .includes('aVeryLongVariableNameThatCannotBeWrappedAnywhereBecauseItHasNoSpaces'),
    );
});

test('wrapping never splits a Mermaid named entity in half', () => {
    // Each `"` becomes the six-character entity `#quot;` but renders as one
    // glyph; a break inside it would emit a literal `#quo` into the label.
    const doc = docOf('Main', [
        display(1, '"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" and "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"'),
        end(2),
    ]);
    const chart = generateMermaid(doc)[0].mermaid;
    const broken = chart.replace(/#(?:quot|amp|lt|gt);/g, '');
    assert.ok(!broken.includes('#'), `entity split across lines:\n${chart}`);
});

test('a long branch label is wrapped on the decision edge', () => {
    const doc = docOf('Main', [
        {
            stepNum: 1, type: 'decision', label: 'Is the supplied configuration record valid?', branches: [{
                letter: 'A',
                label: 'YES (the record is present, non-empty and syntactically well formed)',
                steps: [display(1, '"ok"')],
            }],
        },
        end(2),
    ]);
    const chart = generateMermaid(doc)[0].mermaid;
    const edgeLabel = /-->\|"([^"]*)"\|/.exec(chart);
    assert.ok(edgeLabel, `expected a labelled decision edge:\n${chart}`);
    assert.ok(edgeLabel[1].includes('<br/>'), `branch label was not wrapped: ${edgeLabel[1]}`);
    for (const line of edgeLabel[1].split('<br/>')) {
        assert.ok(renderedLength(line) <= LABEL_WRAP_CHARS);
    }
});
