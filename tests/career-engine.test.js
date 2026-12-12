import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeCareer, coherence, findPaths, incomeDistance } from '../assets/js/career-engine.js';
import { findContradictions, validateRules } from '../assets/js/decision-engine.js';
import { evaluate, resolvePath, validateQuestions } from '../assets/js/question-engine.js';
import { buildReport, toMarkdown } from '../assets/js/report-generator.js';
import { loadBank } from './helpers.js';

const bank = loadBank();
const { career, rules, questions } = bank;
const found = (answers) => findContradictions(rules, answers).map((r) => r.id);
const status = (answers) => Object.fromEntries(coherence(career, rules, answers).map((d) => [d.id, d.status]));
const paths = (answers) => findPaths(career, answers).map((p) => p.id);
const shown = (answers) => resolvePath(questions, answers).path.map((q) => q.id);

const ambitious = {
  'ca.situation': 'working',
  'ca.education': 2,
  'ca.field': 'business',
  'ca.experience': 0,
  'ca.bond': 'clt',
  'ca.income': 1,
  'ca.location': 'town',
  'ca.mobility': 'no',
  'ca.income_goal': 4,
  'ca.income_min': 2,
  'ca.deadline': 1,
  'ca.move': 'change',
  'ca.sectors': ['health', 'engineering'],
  'ca.mode': 'onsite',
  'ca.nature': ['care'],
  'ca.interests': ['science'],
  'ca.study': 0,
  'ca.risk': 'high',
  'ca.barriers': ['money', 'time']
};

test('o percurso de carreira se adapta à situação', () => {
  assert.ok(!shown({ 'ca.education': 2 }).includes('ca.course_area'));
  assert.ok(shown({ 'ca.education': 5 }).includes('ca.course_area'));
  assert.ok(!shown({ 'ca.situation': 'searching' }).includes('ca.bond'));
  assert.ok(shown({ 'ca.situation': 'both' }).includes('ca.bond'));
  const beginner = shown({ 'ca.field': 'none' });
  assert.ok(beginner.includes('ca.sectors'));
  assert.ok(!beginner.includes('ca.experience') && !beginner.includes('ca.move'));
  assert.ok(!shown({ 'ca.field': 'tech', 'ca.move': 'stay' }).includes('ca.sectors'));
});

test('o banco completo e as regras continuam íntegros', () => {
  assert.deepEqual(validateQuestions(questions), []);
  assert.deepEqual(validateRules(rules, questions), []);
});

test('condição de distância entre respostas', () => {
  const condition = { q: 'b', minus: 'a', gte: 2 };
  assert.equal(evaluate(condition, { a: 1, b: 3 }), true);
  assert.equal(evaluate(condition, { a: 2, b: 3 }), false);
  assert.equal(evaluate(condition, { b: 3 }), false);
  assert.equal(evaluate(condition, { a: '1', b: 3 }), false);
  const errors = validateQuestions([{ id: 'x', type: 'text', text: 'x' }, { id: 'y', type: 'text', text: 'y', showIf: { q: 'x', minus: 'z', gte: 1 } }]);
  assert.match(errors.join(), /inexistente/);
});

test('regras combinadas detectam incoerências', () => {
  const ids = found(ambitious);
  for (const id of ['career-goal-deadline', 'career-goal-experience', 'career-goal-without-study',
    'career-regulated-degree', 'career-location-limits', 'career-risk-below-minimum']) {
    assert.ok(ids.includes(id), id);
  }
  assert.ok(!ids.includes('career-change-without-risk'));
  assert.ok(!found({ ...ambitious, 'ca.deadline': 5 }).includes('career-goal-deadline'));
  assert.ok(!found({ ...ambitious, 'ca.mobility': 'yes' }).includes('career-location-limits'));
  assert.ok(found({ ...ambitious, 'ca.risk': 'low' }).includes('career-change-without-risk'));
  assert.ok(found({ 'ca.income_min': 4, 'ca.income_goal': 3 }).includes('career-minimum-above-goal'));
});

test('dados ausentes viram "dados insuficientes", não coerência', () => {
  assert.deepEqual(found({}), []);
  assert.ok(Object.values(status({})).every((s) => s === 'insufficient'));
  assert.deepEqual(paths({}), []);
  assert.equal(incomeDistance({ 'ca.income': 1 }), null);
  assert.equal(incomeDistance({ 'ca.income': 0, 'ca.income_goal': 3 }), 3);
});

test('dimensões em tensão e sem conflito', () => {
  assert.equal(status(ambitious).income, 'tension');
  assert.equal(status(ambitious).location, 'tension');
  const calm = { ...ambitious, 'ca.income': 3, 'ca.income_goal': 3, 'ca.deadline': 5, 'ca.risk': 'medium' };
  assert.equal(status(calm).income, 'clear');
  assert.equal(status(calm).risk, 'clear');
  assert.equal(status(calm).study, 'clear');
});

test('caminhos dependem do que foi declarado', () => {
  assert.deepEqual(paths(ambitious), ['transition', 'qualify', 'independent']);
  assert.deepEqual(paths({ 'ca.field': 'none' }), ['entry']);
  assert.deepEqual(paths({ 'ca.move': 'stay', 'ca.mode': 'remote' }), ['grow', 'remote']);
  assert.ok(paths({ 'ca.risk': 'low', 'ca.education': 5 }).includes('public'));
  assert.equal(findPaths(career, { 'ca.field': 'none' })[0].confidence, 'hypothesis');
});

test('quem fica na área recebe as competências dela', () => {
  const result = analyzeCareer(career, rules, questions, { 'ca.field': 'tech', 'ca.move': 'stay' });
  assert.deepEqual(result.sectors.map((s) => s.label), ['Tecnologia']);
});

test('todo setor escolhível tem competências, e todo caminho está completo', () => {
  const options = questions.find((q) => q.id === 'ca.sectors').options.map((o) => o.value);
  for (const value of options.filter((v) => v !== 'other')) assert.ok(career.sectors[value], value);
  const ids = new Set(questions.map((q) => q.id));
  for (const path of career.paths) {
    for (const key of ['label', 'summary', 'training', 'transition', 'scenario']) assert.ok(path[key], `${path.id}.${key}`);
    for (const key of ['skills', 'barriers', 'risks']) assert.ok(path[key].length, `${path.id}.${key}`);
    for (const q of path.basedOn) assert.ok(ids.has(q), q);
  }
  for (const dimension of career.dimensions) for (const q of dimension.needs) assert.ok(ids.has(q), q);
  const dimensions = new Set(career.dimensions.map((d) => d.id));
  for (const rule of rules) if (rule.dimension) assert.ok(dimensions.has(rule.dimension), rule.id);
});

test('o relatório traz a carreira com evidências e limites', () => {
  const report = buildReport(bank, { answers: ambitious });
  assert.equal(report.career.distance.bands, 3);
  assert.equal(report.career.barriers.length, 2);
  assert.ok(report.career.paths[0].evidence.length >= 3);
  const markdown = toMarkdown(report);
  for (const expected of [/## Carreira/, /3 faixas/, /Transição gradual de área/, /Limites desta leitura/]) {
    assert.match(markdown, expected);
  }
});

test('sem respostas de carreira o relatório não a menciona', () => {
  const report = buildReport(bank, { answers: { 'id.stability': 5 } });
  assert.equal(report.career, null);
  assert.doesNotMatch(toMarkdown(report), /## Carreira/);
});
