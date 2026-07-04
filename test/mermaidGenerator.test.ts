import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseDocument } from '../src/mermaid/Aps145Parser';
import { parseDefaultDocument } from '../src/mermaid/DefaultParser';
import { generateMermaid } from '../src/mermaid/MermaidGenerator';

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
    const doc = parseDocument(`@aps145
---
Data Structures:
NameInfo
- firstName
- lastName
SenecaStudent
- studentID
- name (type: NameInfo)
---

Main ()
1. DISPLAY: "hi"
2. End
`);
    const charts = generateMermaid(doc);
    assert.equal(charts[0].title, 'Data Structures');
    assert.equal(charts[1].title, 'Main()');
});

test('each structure gets its own styled rectangle', () => {
    const doc = parseDocument(`@aps145
---
Data Structures:
NameInfo
- firstName
SenecaStudent
- name (type: NameInfo)
---

Main ()
1. End
`);
    const structChart = generateMermaid(doc)[0].mermaid;
    // Distinct definitions region via a classDef fill.
    assert.ok(structChart.includes('classDef structDef'));
    assert.ok(structChart.includes('class struct_NameInfo structDef'));
    assert.ok(structChart.includes('class struct_SenecaStudent structDef'));
    // Dependency edge points from the user to its dependency.
    assert.ok(structChart.includes('struct_SenecaStudent -.'));
    assert.ok(structChart.includes('.-> struct_NameInfo'));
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

test('APS145 nested REPEAT with absolute path target resolves (issue #3)', () => {
    const doc = parseDocument(`
main()
    1. DECLARE:
        counter
    2. Keep processing?
        A. YES:
            1. ASSIGN: x = 0
            2. Is x < 5?
                A. YES:
                    1. DISPLAY: <x>
                    2. REPEAT: from Step #2.A.2
            3. REPEAT: from Step #2
        B. NO:
            1. End
`);
    const chart = generateMermaid(doc)[0].mermaid;
    assertRepeatEdgesResolve(chart);
    assert.ok(chart.includes('-. REPEAT .-> main_s2_A_s2'));
    assert.ok(chart.includes('-. REPEAT .-> main_s2'));
});

test('collection attribute draws a dependency edge to the element structure (issue #6)', () => {
    const doc = parseDocument(`@aps145
---
Data Structures:
Student
- studentID
ClassRoster
- students (Collection of type: Student)
---

Main ()
1. End
`);
    const structChart = generateMermaid(doc)[0].mermaid;
    assert.ok(structChart.includes('- students (Collection of type: Student)'));
    assert.ok(structChart.includes('struct_ClassRoster -.'));
    assert.ok(structChart.includes('.-> struct_Student'));
});

test('no structures -> no Data Structures chart', () => {
    const doc = parseDocument(`@aps145
Main ()
1. DISPLAY: "hi"
2. End
`);
    const charts = generateMermaid(doc);
    assert.ok(!charts.some(c => c.title === 'Data Structures'));
});
