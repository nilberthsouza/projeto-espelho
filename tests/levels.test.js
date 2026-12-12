import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { questionsFor, resolvePath, validateAnswer, LEVELS } from '../assets/js/question-engine.js';
import { projectSalary, describeSalary } from '../assets/js/salary-engine.js';

const load = (name) => JSON.parse(readFileSync(new URL(`../assets/data/${name}.json`, import.meta.url)));
const modules = ['identity', 'dreams', 'career', 'relationships'].map(load);
const all = modules.flatMap((m) => m.questions);
const config = load('career').career.salary;
const rank = (q) => LEVELS.indexOf(q.level ?? 'full');
const ids = (questions) => new Set(questions.map((q) => q.id));
const spine = (level) => resolvePath(questionsFor(all, level, {}), {}).path.length;
const leaves = (c) => (!c ? [] : (c.all ?? c.any)?.flatMap(leaves) ?? [c]);

test('cada versão contém a anterior e a curta é bem menor', () => {
  assert.ok(spine('short') < spine('medium') && spine('medium') < spine('full'));
  assert.ok(spine('short') <= spine('full') / 2);
  assert.equal(questionsFor(all, 'full', {}).length, all.length);
});

test('nenhuma ramificação depende de pergunta que a versão não faz', () => {
  const byId = new Map(all.map((q) => [q.id, q]));
  for (const q of all) {
    for (const leaf of leaves(q.showIf)) assert.ok(rank(byId.get(leaf.q)) <= rank(q), `${q.id} depende de ${leaf.q}`);
  }
});

test('perguntas de segurança estão na versão curta', () => {
  const short = ids(questionsFor(all, 'short', {}));
  const signals = load('relationships').relationships.safety.signals.flatMap((s) => leaves(s.when));
  for (const { q } of signals) assert.ok(short.has(q), q);
});

test('uma resposta pode abrir aprofundamento, e o que já foi respondido continua', () => {
  const has = (answers, id) => ids(questionsFor(all, 'short', answers)).has(id);
  assert.ok(!has({}, 're.betrayal'));
  assert.ok(has({ 're.satisfaction': 2 }, 're.betrayal'));
  assert.ok(!has({ 'ca.savings': 'reserve' }, 'ca.spending'));
  assert.ok(has({ 'ca.savings': 'none' }, 'ca.spending'));
  assert.ok(has({ 'ca.risk': 'low' }, 'ca.risk'));
});

test('valor em reais só aceita número positivo', () => {
  const question = all.find((q) => q.id === 'ca.salary');
  assert.ok(validateAnswer(question, 2500));
  assert.ok(validateAnswer(question, undefined), 'pode pular');
  for (const bad of [-1, 0, NaN, Infinity, '2500', 1e9]) assert.ok(!validateAnswer(question, bad), String(bad));
});

const project = (salary, goal, years) => projectSalary(config, { 'ca.salary': salary, 'ca.salary_goal': goal, 'ca.deadline': years });

test('calcula o crescimento necessário e compara ficar com trocar de emprego', () => {
  const p = project(3000, 6000, 5);
  assert.ok(Math.abs(p.requiredRate - 0.1487) < 0.001);
  assert.equal(Math.round(p.staying), 3153);
  assert.equal(p.switches, 2);
  assert.equal(Math.round(p.switching), 3539);
  assert.equal(p.verdict, 'unrealistic');
  assert.equal(project(3000, 3150, 5).verdict, 'staying');
  assert.equal(project(3000, 3500, 5).verdict, 'switching');
  assert.equal(project(3000, 4000, 5).verdict, 'stretch');
});

test('sem valores, sem prazo ou sem aumento desejado não há conta', () => {
  assert.equal(project(undefined, 6000, 5), null);
  assert.equal(project(3000, undefined, 5), null);
  assert.equal(project(3000, 2000, 5), null);
  assert.equal(project(3000, 6000, undefined), null);
  assert.equal(describeSalary(config, null), null);
});

test('o texto mostra valores, percentuais e as fontes', () => {
  const text = describeSalary(config, project(3000, 6000, 5));
  assert.match(text.lines[0], /14,9% ao ano acima da inflação/);
  assert.ok(text.sources.length >= 2 && text.sources.every((s) => s.url.startsWith('https://')));
});
