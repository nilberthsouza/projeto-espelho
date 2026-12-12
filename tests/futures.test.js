import test from 'node:test';
import assert from 'node:assert/strict';
import { availableScenarios, simulate } from '../assets/js/future-engine.js';
import { findContradictions } from '../assets/js/decision-engine.js';
import { relationshipContradictions } from '../assets/js/relationship-engine.js';
import { checkCondition, validateAnswer } from '../assets/js/question-engine.js';
import { coverage, MODULE_FILES } from '../scripts/coverage.js';
import { loadBank, loadFutures, loadModule } from './helpers.js';

const bank = loadBank();
const config = loadFutures();
const ids = (answers) => findContradictions(bank.rules, answers).map((r) => r.id);

test('cenários usam perguntas e respostas válidas', () => {
  const known = new Map(bank.questions.map((q) => [q.id, q]));
  const errors = [];
  for (const scenario of config.scenarios) {
    checkCondition(scenario.when, known, scenario.id, errors);
    for (const [id, value] of Object.entries(scenario.changes)) assert.ok(validateAnswer(known.get(id), value), `${scenario.id}: ${id}`);
    for (const key of ['label', 'gain', 'cost', 'needs']) assert.ok(scenario[key], `${scenario.id}.${key}`);
  }
  assert.deepEqual(errors, []);
});

test('a simulação mostra o que muda sem alterar as respostas', () => {
  const answers = {
    'ca.situation': 'working', 'ca.education': 2, 'ca.field': 'business', 'ca.experience': 3,
    'ca.income': 1, 'ca.income_goal': 3, 'ca.deadline': 1, 'ca.study': 0, 'ca.move': 'stay'
  };
  const copy = structuredClone(answers);
  const result = simulate(config, bank, answers, ['more-time', 'change-field']);
  assert.deepEqual(answers, copy);
  assert.ok(result.resolved.includes('Objetivo e prazo'));
  assert.ok(result.remaining.includes('Objetivo e estudo'));
  assert.ok(result.opened.includes('Transição gradual de área'));
  assert.ok(result.closed.includes('Crescer na área atual'));
  assert.match(result.limitations.join(' '), /Não é previsão/);
});

test('só aparecem cenários que se aplicam, e sem dados não há nenhum', () => {
  assert.deepEqual(availableScenarios(config, bank, {}), []);
  const offered = availableScenarios(config, bank, { 'ca.study': 3, 'ca.mode': 'remote' }).map((s) => s.id);
  assert.ok(!offered.includes('study-more') && !offered.includes('remote'));
  assert.deepEqual(simulate(config, bank, {}, ['remote']).scenarios, []);
});

test('contradições cruzam módulos e exigem os dois lados', () => {
  const crossed = bank.rules.filter((r) => r.cross);
  assert.ok(crossed.length >= 6);
  for (const rule of crossed) {
    assert.ok(new Set(rule.evidence.map((id) => id.split('.')[0])).size >= 2, rule.id);
  }
  assert.ok(ids({ 'id.stability': 5, 'ca.risk': 'high' }).includes('cross-stability-vs-career-risk'));
  assert.deepEqual(ids({ 'id.stability': 5 }), []);
  const far = { 're.status': 'dating', 're.distance': 'yes', 're.together': 'yes', 're.reunion': 'intention', 'ca.mobility': 'no' };
  const found = (answers) => relationshipContradictions(bank.relationships, bank.rules, answers).map((r) => r.id);
  assert.ok(found(far).includes('cross-distance-vs-staying'));
  assert.ok(!found({ ...far, 're.fear': 'often' }).includes('cross-distance-vs-staying'));
});

test('o grafo permite milhares de percursos, sem pergunta inalcançável', () => {
  const results = MODULE_FILES.map((name) => coverage(loadModule(name).questions));
  assert.ok(results.every((r) => r.unreachable.length === 0));
  assert.ok(results.reduce((total, r) => total * r.paths, 1) >= 1000);
});
