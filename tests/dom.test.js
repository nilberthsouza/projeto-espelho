import test from 'node:test';
import assert from 'node:assert/strict';
import { h } from '../assets/js/dom.js';

test('listas aninhadas viram elementos, nunca "[object ...]"', () => {
  globalThis.document = { createElement: () => ({ append(...children) { this.children = children; } }) };
  const [a, b, c] = [{}, {}, {}];
  assert.deepEqual(h('div', {}, [a, [b, [c, null]]], false).children, [a, b, c]);
  delete globalThis.document;
});
