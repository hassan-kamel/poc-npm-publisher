import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useSpacing, useToken } from '../dist/index.js';

function Probe() {
  const accent = useToken('colorAccent');
  const spacing = useSpacing(3);
  return createElement('span', null, `${accent}|${spacing.join(',')}`);
}

test('resolves tokens during render', () => {
  const html = renderToStaticMarkup(createElement(Probe));
  assert.equal(html, '<span>#C2410C|4,8,12</span>');
});
