import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '../dist/index.js';

test('renders the accent token and the radius token', () => {
  const html = renderToStaticMarkup(createElement(Button, { label: 'Redeem' }));

  assert.match(html, /^<button type="button" style="/);
  assert.ok(html.includes('#C2410C'));
  assert.ok(html.includes('border-radius:12px'));
  assert.ok(html.includes('padding:8px 16px'));
  assert.ok(html.includes('Redeem'));
});
