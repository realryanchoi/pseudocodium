import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    parseAttribute,
    collectStructures,
    orderStructures,
    collectAndOrderStructures,
} from '../src/parse/Structures';

// ---------------------------------------------------------------------------
// parseAttribute
// ---------------------------------------------------------------------------

test('parseAttribute: plain name', () => {
    assert.deepEqual(parseAttribute('firstName'), { name: 'firstName' });
});

test('parseAttribute: descriptive note preserved as note, not type', () => {
    assert.deepEqual(parseAttribute('nickname (short version of the name)'), {
        name: 'nickname',
        note: 'short version of the name',
    });
});

test('parseAttribute: type annotation recognised', () => {
    assert.deepEqual(parseAttribute('name (type: NameInfo)'), {
        name: 'name',
        structType: 'NameInfo',
    });
});

test('parseAttribute: type annotation is case-insensitive on the keyword', () => {
    assert.deepEqual(parseAttribute('name (Type: NameInfo)'), {
        name: 'name',
        structType: 'NameInfo',
    });
});

test('parseAttribute: collection annotation recognised', () => {
    assert.deepEqual(parseAttribute('grades (Collection of type: Grade)'), {
        name: 'grades',
        structType: 'Grade',
        collection: true,
    });
});

test('parseAttribute: collection annotation is case-insensitive', () => {
    assert.deepEqual(parseAttribute('grades (collection of type: Grade)'), {
        name: 'grades',
        structType: 'Grade',
        collection: true,
    });
});

test('parseAttribute: collection of a primitive type', () => {
    assert.deepEqual(parseAttribute('scores (Collection of type: float)'), {
        name: 'scores',
        structType: 'float',
        collection: true,
    });
});

// ---------------------------------------------------------------------------
// collectStructures
// ---------------------------------------------------------------------------

test('single structure used by a single function', () => {
    const text = `@aps145
---
Data Structures:
Point
- x
- y
---

DrawPoint (p)
1. DISPLAY: "<p.x>, <p.y>"
`;
    const structs = collectStructures(text);
    assert.equal(structs.length, 1);
    assert.equal(structs[0].name, 'Point');
    assert.deepEqual(structs[0].attributes.map(a => a.name), ['x', 'y']);
});

test('multiple independent structures', () => {
    const text = `
Point
- x
- y

Color
- red
- green
- blue
`;
    const structs = collectStructures(text);
    assert.deepEqual(structs.map(s => s.name), ['Point', 'Color']);
});

test('inline structure definition inside a function body is collected', () => {
    const text = `main()
class
    -number
    -name
    -marks
1. DECLARE: NCC = EMPTY(Type: class)
`;
    const structs = collectStructures(text);
    assert.equal(structs.length, 1);
    assert.equal(structs[0].name, 'class');
    assert.deepEqual(structs[0].attributes.map(a => a.name), ['number', 'name', 'marks']);
});

test('a structure used by multiple functions is collected only once', () => {
    const text = `
SenecaStudent
- studentID
- programCode

AddStudent (s)
1. DISPLAY: "added"

RemoveStudent (s)
1. DISPLAY: "removed"

SenecaStudent
- studentID
- programCode
`;
    const structs = collectStructures(text);
    assert.equal(structs.filter(s => s.name === 'SenecaStudent').length, 1);
});

test('no structures -> empty list', () => {
    const text = `main ()
1. DISPLAY: "hello"
2. End
`;
    assert.deepEqual(collectStructures(text), []);
});

// ---------------------------------------------------------------------------
// orderStructures
// ---------------------------------------------------------------------------

test('nested structures: dependency is ordered before its user', () => {
    // Deliberately declare the user (SenecaStudent) BEFORE its dependency
    // (NameInfo) to prove ordering, not source order, decides output.
    const structs = collectStructures(`
SenecaStudent
- studentID
- name (type: NameInfo)

NameInfo
- firstName
- lastName
`);
    const ordered = orderStructures(structs);
    assert.deepEqual(ordered.map(s => s.name), ['NameInfo', 'SenecaStudent']);
});

test('independent structures keep source order', () => {
    const ordered = collectAndOrderStructures(`
Alpha
- a

Beta
- b
`);
    assert.deepEqual(ordered.map(s => s.name), ['Alpha', 'Beta']);
});

test('collection reference orders the element structure before its user', () => {
    const text = `@aps145
---
Data Structures:

ClassRoster
- courseCode
- students (Collection of type: Student)

Student
- studentID
- name
---
`;
    const ordered = collectAndOrderStructures(text);
    assert.deepEqual(ordered.map(s => s.name), ['Student', 'ClassRoster']);
});

test('mutually referencing structures are ordered, not rejected', () => {
    const structs = collectStructures(`
A
- toB (type: B)

B
- toA (type: A)
`);
    // No ordering can satisfy both references, so the edge that closes the
    // cycle (B -> A) is dropped and the other one still orders the pair.
    assert.deepEqual(orderStructures(structs).map(s => s.name), ['B', 'A']);
});

test('self-referential structure (a linked-list node) is kept once', () => {
    const structs = collectStructures(`
Node
- value
- next (type: Node)
`);
    assert.deepEqual(orderStructures(structs).map(s => s.name), ['Node']);
});
