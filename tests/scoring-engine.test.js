import test from 'node:test';
import assert from 'node:assert/strict';
import { computeIndicators, detectThemes, evidenceOf } from '../assets/js/scoring-engine.js';

const scale = (id, indicators, extra = {}) => ({ id, type: 'agreement', indicators, ...extra });
const defs = { a: { label: 'A' }, b: { label: 'B' } };

test('normaliza e inverte escalas', () => {
  assert.deepEqual(evidenceOf(scale('q', { a: 1, b: -1 }), 5), { a: 1, b: 0 });
});

test('respeita pesos', () => {
  const questions = [scale('x', { a: 1 }, { weight: 3 }), scale('y', { a: 1 })];
  const [a] = computeIndicators(defs, questions, { x: 4, y: 2 });
  assert.equal(a.score, 63);
});

test('sem dados não há nota, e indicadores são independentes', () => {
  const [a, b] = computeIndicators(defs, [scale('x', { a: 1 })], { x: 5 });
  assert.equal(a.score, 100);
  assert.equal(a.confidence, 'hypothesis');
  assert.equal(b.score, null);
  assert.equal(b.status, 'insufficient');
});

test('sinais opostos são marcados como contraditórios', () => {
  const [a] = computeIndicators(defs, [scale('x', { a: 1 }), scale('y', { a: 1 })], { x: 5, y: 1 });
  assert.equal(a.status, 'contradictory');
  assert.equal(a.confidence, 'hypothesis');
});

test('resultados ficam entre 0 e 100', () => {
  const question = { id: 'q', type: 'single', options: [{ value: 'v', effects: { a: 9, b: -9 } }] };
  const [a, b] = computeIndicators(defs, [question], { q: 'v' });
  assert.equal(a.score, 100);
  assert.equal(b.score, 0);
});

test('um tema só vira hipótese com sinais em três perguntas', () => {
  const themes = { t: { label: 'T' } };
  const make = (id) => ({ id, type: 'multiple', options: [{ value: 'v', themes: ['t'] }] });
  const questions = [make('x'), make('y'), make('z')];
  assert.equal(detectThemes(themes, questions, { x: ['v'], y: ['v'] }).length, 0);
  assert.equal(detectThemes(themes, questions, { x: ['v'], y: ['v'], z: ['v'] }).length, 1);
});
