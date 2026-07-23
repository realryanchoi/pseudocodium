import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as path from 'path';

import { tokenTypesLegend, tokenCodes } from '../src/tokenTypes';
import { StandardRegistry } from '../src/standard/StandardRegistry';

const BUNDLED_STANDARDS = path.join(__dirname, '..', '..', 'standards');

test('token codes are the legend indices, with no drift', () => {
    assert.equal(tokenCodes.size, tokenTypesLegend.length);
    tokenTypesLegend.forEach((type, index) => {
        assert.equal(tokenCodes.get(type), index, `${type} maps to its legend index`);
    });
});

test('legend has no duplicate token types', () => {
    assert.equal(new Set(tokenTypesLegend).size, tokenTypesLegend.length);
});

test('every bundled standard only uses token types the legend can render', async () => {
    const reg = new StandardRegistry();
    await reg.load([BUNDLED_STANDARDS]);
    const known = new Set(tokenTypesLegend);

    for (const name of reg.names()) {
        const standard = reg.resolve(name)!;
        for (const tokenType of Object.keys(standard.highlight)) {
            assert.ok(
                known.has(tokenType),
                `standard "${name}" uses unknown token type "${tokenType}" (not in tokenTypes.ts legend)`,
            );
        }
    }
});
