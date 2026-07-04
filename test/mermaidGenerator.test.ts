import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseDocument } from '../src/mermaid/Aps145Parser';
import { generateMermaid } from '../src/mermaid/MermaidGenerator';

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

test('no structures -> no Data Structures chart', () => {
    const doc = parseDocument(`@aps145
Main ()
1. DISPLAY: "hi"
2. End
`);
    const charts = generateMermaid(doc);
    assert.ok(!charts.some(c => c.title === 'Data Structures'));
});
