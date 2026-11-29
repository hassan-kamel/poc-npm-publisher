import test from 'node:test';
import assert from 'node:assert/strict';
import { scale, token, tokens } from '../dist/index.js';

test('exposes the palette', () => {
  assert.equal(token('colorAccent'), '#C2410C');
  assert.equal(token('colorInk'), '#1C1917');
  assert.equal(tokens.radiusMd, 12);
});

test('scales the spacing unit', () => {
  assert.deepEqual(scale(tokens.spaceUnit, 4), [4, 8, 12, 16]);
});
