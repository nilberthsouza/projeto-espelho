import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeRelationship, assessSafety, relationshipContradictions } from '../assets/js/relationship-engine.js';
import { validateRules } from '../assets/js/decision-engine.js';
import { checkCondition, resolvePath, validateQuestions } from '../assets/js/question-engine.js';
import { buildReport, toMarkdown } from '../assets/js/report-generator.js';
import { loadBank } from './helpers.js';

const bank = loadBank();
const { relationships: config, rules, questions } = bank;
const findings = (answers) => analyzeRelationship(config, answers).findings.map((f) => f.id);
const shown = (answers) => resolvePath(questions, answers).path.map((q) => q.id).filter((id) => id.startsWith('re.'));

const calm = {
  're.status': 'dating', 're.fear': 'never', 're.control': ['none'], 're.violence': ['none'],
  're.duration': 1, 're.distance': 'no', 're.initiative': 5, 're.effort': 1, 're.concessions': 'both',
  're.trust': 5, 're.check': 'never', 're.respect': 5, 're.communication': 4, 're.repair': 'talk',
  're.support': 5, 're.together': 'yes', 're.children': 'yes', 're.children_partner': 'yes',
  're.marriage': 'yes', 're.marriage_partner': 'yes', 're.finances': 'agreed', 're.location': 'aligned'
};
const strained = {
  ...calm, 're.effort': 5, 're.initiative': 1, 're.trust': 4, 're.check': 'often', 're.communication': 1,
  're.together': 'yes', 're.location': 'never'
};

test('o percurso se adapta à situação afetiva e à distância', () => {
  assert.deepEqual(shown({ 're.status': 'none' }), ['re.status', 're.children', 're.marriage', 're.abroad']);
  assert.ok(!shown(calm).includes('re.reunion'));
  const far = shown({ ...calm, 're.distance': 'yes', 're.reunion': 'intention' });
  for (const id of ['re.reunion', 're.mover', 're.visits', 're.contact']) assert.ok(far.includes(id), id);
  assert.ok(!shown({ ...calm, 're.distance': 'yes', 're.reunion': 'choice' }).includes('re.mover'));
  assert.ok(!shown({ 're.status': 'living' }).includes('re.distance'));
});

test('o banco, as condições e as regras são íntegros', () => {
  assert.deepEqual(validateQuestions(questions), []);
  assert.deepEqual(validateRules(rules, questions), []);
  const known = new Map(questions.map((q) => [q.id, q]));
  const errors = [];
  for (const item of [...config.safety.signals, ...config.findings, ...config.dimensions]) {
    checkCondition(item.when, known, item.id, errors);
    for (const id of [...(item.basedOn ?? []), ...(item.needs ?? [])]) assert.ok(known.has(id), id);
  }
  assert.deepEqual(errors, []);
  const dimensions = new Set(config.dimensions.map((d) => d.id));
  for (const finding of config.findings) {
    assert.ok(dimensions.has(finding.dimension), finding.id);
    for (const key of ['title', 'why', 'suggestion', 'limit']) assert.ok(finding[key], `${finding.id}.${key}`);
  }
});

test('cada sinal de risco, sozinho, ativa o protocolo', () => {
  const cases = [
    { 're.fear': 'sometimes' }, { 're.fear': 'often' },
    ...['phone', 'money', 'people', 'movement'].map((v) => ({ 're.control': [v] })),
    ...['threat', 'physical', 'objects', 'sex', 'leaving'].map((v) => ({ 're.violence': [v] })),
    { 're.violence': ['none', 'physical'] }
  ];
  for (const answers of cases) assert.equal(assessSafety(config, answers).active, true, JSON.stringify(answers));
  assert.equal(assessSafety(config, { 're.violence': ['physical'] }).isUrgent, true);
  assert.equal(assessSafety(config, { 're.fear': 'sometimes' }).isUrgent, false);
  for (const answers of [{}, calm, { 're.fear': 'skip', 're.control': ['skip'], 're.violence': ['skip'] }]) {
    assert.equal(assessSafety(config, answers).active, false);
  }
  const numbers = config.safety.channels.map((c) => c.number);
  assert.ok(numbers.includes('180') && numbers.includes('190'));
  assert.match(config.safety.guidance.join(' '), /Não confronte/);
});

test('com risco, não há diagnóstico, contradição ou sugestão de conversa', () => {
  const answers = { ...strained, 're.violence': ['threat'] };
  const result = analyzeRelationship(config, answers);
  assert.deepEqual([result.findings, result.dimensions, result.broad], [[], [], null]);
  assert.deepEqual(relationshipContradictions(config, rules, answers), []);
  assert.ok(relationshipContradictions(config, rules, strained).length >= 2);

  const report = buildReport(bank, { answers });
  assert.equal(report.relationship.safety.active, true);
  assert.deepEqual(report.contradictions, []);
  const markdown = toMarkdown(report);
  assert.match(markdown, /Sua segurança vem primeiro/);
  assert.match(markdown, /\*\*190\*\*/);
  assert.doesNotMatch(markdown, /O que experimentar/);
});

test('diagnósticos trazem confiança, evidências e limites', () => {
  assert.deepEqual(findings(calm), []);
  assert.ok(analyzeRelationship(config, calm).dimensions.every((d) => d.status === 'clear'));
  assert.deepEqual(findings(strained), ['uneven-effort', 'low-trust', 'hard-talks', 'not-talked']);
  const report = buildReport(bank, { answers: strained });
  const [first] = report.relationship.findings;
  assert.equal(first.confidence, 'probable');
  assert.equal(first.evidence.length, 2);
  assert.ok(report.relationship.broad);
  assert.match(toMarkdown(report), /## Relacionamento[\s\S]*Limite:/);
});

test('uma variável isolada não gera alerta geral nem fala em término', () => {
  const result = analyzeRelationship(config, { ...calm, 're.children_partner': 'no' });
  assert.deepEqual(result.findings.map((f) => f.id), ['children-differ']);
  assert.equal(result.broad, null);
  const texts = [config.broad, ...config.findings].map((f) => `${f.title} ${f.why ?? f.text} ${f.suggestion ?? ''}`);
  assert.doesNotMatch(texts.join(' '), /termine|término|terminar|separação|separar-se|divórcio|romp/i);
});

test('dados ausentes ou fora de um relacionamento não geram conclusão', () => {
  assert.deepEqual(analyzeRelationship(config, {}).dimensions, []);
  assert.deepEqual(analyzeRelationship(config, { 're.status': 'none' }).dimensions, []);
  const partial = analyzeRelationship(config, { 're.status': 'dating' });
  assert.ok(partial.dimensions.every((d) => d.status === 'insufficient'));
  assert.ok(!partial.dimensions.some((d) => d.id === 'distance'));
  assert.equal(buildReport(bank, { answers: { 'id.stability': 5 } }).relationship, null);
});

test('distância tem leitura própria', () => {
  const far = { ...calm, 're.distance': 'yes', 're.reunion': 'none', 're.mover': 'never', 're.visits': 'rarely', 're.contact': 2 };
  assert.deepEqual(findings(far), ['no-reunion', 'move-unclear', 'distance-contact']);
  assert.ok(relationshipContradictions(config, rules, far).some((r) => r.id === 'relationship-distance-no-plan'));
});
