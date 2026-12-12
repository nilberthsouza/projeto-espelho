import test from 'node:test';
import assert from 'node:assert/strict';
import { findContradictions, validateRules, resolutionStatus } from '../assets/js/decision-engine.js';
import { loadBank } from './helpers.js';

const { rules, questions } = loadBank();
const found = (answers) => findContradictions(rules, answers).map((r) => r.id);

test('as regras referenciam perguntas e alternativas reais', () => {
  assert.deepEqual(validateRules(rules, questions), []);
});

test('regra individual: estabilidade contra risco', () => {
  assert.deepEqual(found({ 'id.stability': 5, 'id.venture': 'yes' }), ['stability-vs-venture']);
  assert.deepEqual(found({ 'id.stability': 2, 'id.venture': 'yes' }), []);
});

test('regra combinada exige todas as condições', () => {
  const answers = { 'id.family': 5, 'id.hours': 'gt60' };
  assert.deepEqual(found(answers), []);
  assert.deepEqual(found({ ...answers, 'id.reduce': 'no' }), ['family-vs-hours']);
});

test('dados ausentes não geram contradição', () => {
  assert.deepEqual(found({}), []);
});

test('regras simultâneas saem ordenadas por prioridade', () => {
  const answers = { 'id.stability': 5, 'id.venture': 'yes', 'id.runway': 'none', 'id.autonomy': 5, 'id.rules': 5 };
  assert.deepEqual(found(answers), ['stability-vs-venture', 'venture-without-runway', 'autonomy-vs-instructions']);
});

test('estado da investigação', () => {
  assert.equal(resolutionStatus('coexist'), 'explained');
  assert.equal(resolutionStatus('open'), 'open');
  assert.equal(resolutionStatus(undefined), 'pending');
});
