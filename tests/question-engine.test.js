import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePath, validateAnswer, validateQuestions, evaluate, progress } from '../assets/js/question-engine.js';
import { loadBank } from './helpers.js';

const { questions } = loadBank();
const ids = (answers) => resolvePath(questions, answers).path.map((q) => q.id);
const byId = (id) => questions.find((q) => q.id === id);

test('o banco de perguntas é íntegro', () => {
  assert.deepEqual(validateQuestions(questions), []);
});

test('cada resposta abre um ramo diferente', () => {
  assert.ok(ids({ 'id.direction': 'yes' }).includes('id.keep'));
  assert.ok(ids({ 'id.direction': 'no' }).includes('id.problem'));
  assert.ok(ids({ 'id.direction': 'unsure' }).includes('id.scenario'));
  assert.ok(!ids({ 'id.direction': 'yes' }).includes('id.problem'));
});

test('o aprofundamento vem logo após a pergunta que o abriu', () => {
  assert.deepEqual(ids({ 'id.direction': 'unsure' }).slice(0, 2), ['id.direction', 'id.scenario']);
});

test('ao mudar uma resposta, o ramo antigo deixa de contar', () => {
  const answers = { 'id.direction': 'no', 'id.change': 'job' };
  answers['id.direction'] = 'yes';
  assert.ok(!('id.change' in resolvePath(questions, answers).answers));
});

test('respostas inválidas são recusadas e não abrem ramos', () => {
  assert.equal(validateAnswer(byId('id.direction'), 'talvez'), false);
  assert.equal(validateAnswer(byId('id.stability'), 6), false);
  assert.equal(validateAnswer(byId('dr.search'), ['business', 'tech', 'art', 'travel']), false);
  assert.equal(validateAnswer(byId('id.values'), ['family']), false);
  assert.equal(validateAnswer(byId('dr.missing'), 'x'.repeat(501)), false);
  assert.equal(ids({ 'id.direction': 'talvez' }).includes('id.keep'), false);
});

test('perguntas obrigatórias e opcionais', () => {
  assert.equal(validateAnswer(byId('id.direction'), undefined), false);
  assert.equal(validateAnswer(byId('dr.missing'), ''), true);
});

test('condições com dado ausente não são satisfeitas', () => {
  assert.equal(evaluate({ q: 'a', neq: 'x' }, {}), false);
  assert.equal(evaluate({ any: [{ q: 'a', gte: 1 }, { q: 'b', eq: 'y' }] }, { b: 'y' }), true);
});

test('detecta ciclos, órfãs e referências quebradas', () => {
  const broken = [
    { id: 'a', type: 'text', text: 'a', next: ['a'] },
    { id: 'b', type: 'text', text: 'b', followUp: true },
    { id: 'c', type: 'text', text: 'c', showIf: { q: 'z', eq: 1 } }
  ];
  const errors = validateQuestions(broken).join('\n');
  assert.match(errors, /circular/);
  assert.match(errors, /sem caminho/);
  assert.match(errors, /inexistente/);
});

test('milhares de percursos aleatórios terminam sem beco sem saída', () => {
  let seed = 7;
  const random = (n) => (seed = (seed * 16807) % 2147483647) % n;
  const reached = new Set();
  for (let run = 0; run < 2000; run++) {
    const answers = {};
    for (let step = 0; ; step++) {
      assert.ok(step <= questions.length, 'percurso não terminou');
      const next = resolvePath(questions, answers).path.find((q) => !(q.id in answers));
      if (!next) break;
      reached.add(next.id);
      const values = (next.options ?? []).map((o) => o.value);
      let answer;
      if (next.type === 'ranking') answer = values;
      else if (next.type === 'multiple') answer = [values[random(values.length)]];
      else if (next.type === 'agreement') answer = 1 + random(5);
      else if (next.type === 'scale') answer = next.scale.min + random(next.scale.max - next.scale.min + 1);
      else if (next.type === 'text') answer = 'texto';
      else if (next.type === 'number') answer = 1000 + random(20000);
      else answer = values[random(values.length)];
      assert.ok(validateAnswer(next, answer), next.id);
      answers[next.id] = answer;
    }
  }
  assert.equal(reached.size, questions.length, 'há perguntas inalcançáveis');
  assert.equal(progress(questions, {}, 0), 0);
});
