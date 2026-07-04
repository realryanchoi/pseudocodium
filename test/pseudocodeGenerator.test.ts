import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseDocument } from '../src/mermaid/Aps145Parser';
import {
    generatePseudocode,
    formatStructuresBlock,
    RULE,
} from '../src/mermaid/PseudocodeGenerator';

// ---------------------------------------------------------------------------
// Golden output — locks the exact NameInfo / SenecaStudent formatting from the
// course notes: dashes, blank-line spacing, attribute order, type annotation.
// ---------------------------------------------------------------------------

const GOLDEN_STRUCTURES = `${RULE}
Data Structures:

NameInfo
- firstName
- lastName
- nickname (short version of the name)

SenecaStudent
- studentID
- name (type: NameInfo)
- programCode
- isGraduated
${RULE}`;

test('golden: Data Structures block matches the course example', () => {
    const doc = parseDocument(`@aps145
---
Data Structures:
NameInfo
- firstName
- lastName
- nickname (short version of the name)
SenecaStudent
- studentID
- name (type: NameInfo)
- programCode
- isGraduated
---
`);
    assert.equal(formatStructuresBlock(doc.structures), GOLDEN_STRUCTURES);
});

test('golden: nested structure is emitted before its user regardless of source order', () => {
    // SenecaStudent declared first, NameInfo second — output must reorder.
    const doc = parseDocument(`@aps145
---
Data Structures:
SenecaStudent
- studentID
- name (type: NameInfo)
- programCode
- isGraduated
NameInfo
- firstName
- lastName
- nickname (short version of the name)
---
`);
    assert.equal(formatStructuresBlock(doc.structures), GOLDEN_STRUCTURES);
});

// ---------------------------------------------------------------------------
// Ordering: structures block precedes the first function's doc block.
// ---------------------------------------------------------------------------

test('collection attribute round-trips in canonical form', () => {
    const doc = parseDocument(`@aps145
---
Data Structures:
ClassRoster
- courseCode
- students (Collection of type: Student)
Student
- studentID
---
`);
    const block = formatStructuresBlock(doc.structures);
    assert.ok(block.includes('- students (Collection of type: Student)'));
    // Element structure is defined before the roster that collects it.
    assert.ok(block.indexOf('Student\n- studentID') < block.indexOf('ClassRoster'));
});

test('Data Structures block appears before the first Description/Purpose block', () => {
    const doc = parseDocument(`@aps145
---
Data Structures:
Point
- x
- y
---

---
Description/Purpose:
Draw a point.
Argument(s):
p (type: Point)
Return Value:
NONE
---
DrawPoint (p)
1. DISPLAY: "<p.x>"
`);
    const out = generatePseudocode(doc);
    const structIdx = out.indexOf('Data Structures:');
    const docIdx    = out.indexOf('Description/Purpose:');
    assert.ok(structIdx >= 0, 'structures block present');
    assert.ok(docIdx > structIdx, 'doc block comes after structures block');
});

test('no Data Structures block is emitted when there are no structures', () => {
    const doc = parseDocument(`@aps145
---
Description/Purpose:
Say hello.
Argument(s):
NONE
Return Value:
NONE
---
Greet ()
1. DISPLAY: "hi"
2. End
`);
    const out = generatePseudocode(doc);
    assert.equal(doc.structures.length, 0);
    assert.ok(!out.includes('Data Structures:'), 'no empty structures block');
});

test('structure defined once even when two functions use it', () => {
    const doc = parseDocument(`@aps145
---
Data Structures:
Student
- studentID
---

AddStudent (s)
1. DISPLAY: "add"

RemoveStudent (s)
1. DISPLAY: "remove"
`);
    const out = generatePseudocode(doc);
    const occurrences = out.split('Data Structures:').length - 1;
    assert.equal(occurrences, 1);
});

// ---------------------------------------------------------------------------
// Function doc block round-trips argument/return annotations verbatim.
// ---------------------------------------------------------------------------

test('structure-typed argument annotation is preserved in the doc block', () => {
    const doc = parseDocument(`@aps145
---
Data Structures:
Student
- studentID
---

---
Description/Purpose:
Enrol a student.
Argument(s):
newStudent (Type: Student)
Return Value:
NONE
---
Enrol (newStudent)
1. DISPLAY: "ok"
`);
    const out = generatePseudocode(doc);
    assert.ok(out.includes('newStudent (Type: Student)'));
});
