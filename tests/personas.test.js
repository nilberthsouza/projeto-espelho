import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePath, validateAnswer } from '../assets/js/question-engine.js';
import { buildReport, toMarkdown } from '../assets/js/report-generator.js';
import { decodeProfile, encodeProfile, fullProfile } from '../assets/js/profile-encoder.js';
import { loadBank, loadCompatibility } from './helpers.js';
import { personas } from './personas.js';

const bank = loadBank();
const compatibility = loadCompatibility();
const person = (name) => personas.find((p) => p.name.startsWith(name));
const reportOf = (name) => buildReport(bank, { answers: person(name).answers });
const conflicts = (name) => reportOf(name).contradictions.map((c) => c.id);
const profileOf = (name) => fullProfile(compatibility, bank, person(name).answers);

test('cada persona responde tudo o que lhe é perguntado', () => {
  for (const { name, answers } of personas) {
    for (const question of resolvePath(bank.questions, answers).path) {
      assert.ok(question.id in answers, `${name}: sem resposta para ${question.id}`);
      assert.ok(validateAnswer(question, answers[question.id]), `${name}: ${question.id}`);
    }
  }
});

test('quem não busca renda maior não recebe prazo nem formação "antes do salto"', () => {
  const shown = resolvePath(bank.questions, person('Fábio').answers).path.map((q) => q.id);
  assert.ok(!shown.includes('ca.deadline'));
  const { career } = reportOf('Fábio');
  assert.ok(!career.paths.some((p) => p.id === 'qualify'));
  assert.ok(career.dimensions.every((d) => d.status === 'clear'));
});

test('quem nunca atuou tem a experiência avaliada', () => {
  assert.equal(reportOf('Ana').career.dimensions.find((d) => d.id === 'experience').status, 'tension');
  const modest = { ...person('Ana').answers, 'ca.income_goal': 1 };
  assert.equal(buildReport(bank, { answers: modest }).career.dimensions.find((d) => d.id === 'experience').status, 'clear');
});

test('dois sinais soltos não viram hipótese', () => {
  for (const { name } of personas) {
    for (const h of reportOf(name.split(',')[0]).hypotheses) assert.ok(h.evidence.length >= 3, `${name}: ${h.id}`);
  }
});

test('o casal vê o que ainda não conversou, sem sugestão de término', () => {
  const found = conflicts('Gabriela');
  for (const id of ['couple-abroad-unspoken', 'couple-abroad-education', 'couple-abroad-language', 'couple-move', 'couple-plans', 'couple-children']) {
    assert.ok(found.includes(id), id);
  }
  const markdown = toMarkdown(reportOf('Gabriela'));
  assert.match(markdown, /## Diferenças no relacionamento que vale conversar/);
  assert.match(markdown, /Nenhum deles, sozinho, é motivo para terminar/);
  const questions = bank.rules.filter((r) => r.id.startsWith('couple-')).map((r) => r.question).join(' ');
  assert.doesNotMatch(questions, /termine|término|separação|separar-se/i);
});

test('escolaridade da outra pessoa só importa quando há plano de morar fora', () => {
  const staying = { ...person('Gabriela').answers, 're.abroad': 'no' };
  assert.ok(!buildReport(bank, { answers: staying }).contradictions.some((c) => c.id.startsWith('couple-abroad')));
});

test('com ameaça, nenhuma diferença de casal é apresentada', () => {
  assert.ok(!conflicts('Elisa').some((id) => id.startsWith('couple-')));
});

test('o código de cada persona sobrevive à cópia e rejeita alterações', async () => {
  for (const { name } of personas) {
    const profile = profileOf(name.split(',')[0]);
    const code = await encodeProfile(profile);
    for (const pasted of [code, `"${code}"`, `Meu código: ${code}.`, `*${code}* me diz depois`, `${code.slice(0, 30)}\u200b\n${code.slice(30)}`]) {
      assert.deepEqual(await decodeProfile(compatibility, bank, pasted), profile, name);
    }
    for (let i = 0; i < code.length; i++) {
      const changed = code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1);
      await assert.rejects(decodeProfile(compatibility, bank, changed), `${name}: posição ${i}`);
    }
    await assert.rejects(decodeProfile(compatibility, bank, code + code), { code: 'format' });
    await assert.rejects(decodeProfile(compatibility, bank, code.slice(0, -1)), { code: 'integrity' });
  }
});

test('o que se diz querer é comparado com o que se faz com o dinheiro', () => {
  assert.ok(conflicts('Hugo').includes('money-car-vs-independence'));
  assert.ok(conflicts('Hugo').includes('money-no-safety-net'));
  assert.ok(conflicts('Iara').includes('money-license-vs-installments'));
  assert.equal(reportOf('Hugo').career.dimensions.find((d) => d.id === 'money').status, 'tension');
});

test('as incoerências de dinheiro não disparam fora da situação descrita', () => {
  const has = (name, changes, id) => buildReport(bank, { answers: { ...person(name).answers, ...changes } }).contradictions.some((c) => c.id === id);
  // Veículo de trabalho não é tratado como gasto a rever.
  assert.ok(!has('Hugo', { 'ca.vehicle': 'work' }, 'money-car-vs-independence'));
  assert.ok(!has('Hugo', { 'ca.savings': 'reserve' }, 'money-no-safety-net'));
  assert.ok(!has('Hugo', { 'ca.income': 0 }, 'money-no-safety-net'));
  assert.ok(!has('Iara', { 'ca.license': 'no' }, 'money-license-vs-installments'));
  // Carteira assinada já contribui: a pergunta nem aparece.
  assert.ok(!resolvePath(bank.questions, person('Iara').answers).path.some((q) => q.id === 'ca.pension'));
});

test('insatisfação, distância e falta de base aparecem juntas, sem afirmar traição', () => {
  const found = conflicts('João');
  for (const id of ['couple-children-vs-distance', 'couple-unsatisfied-nothing-built', 'couple-future-without-base', 'couple-doubt']) {
    assert.ok(found.includes(id), id);
  }
  assert.match(toMarkdown(reportOf('João')), /percepção sua/);
  const profile = JSON.stringify(profileOf('João'));
  assert.doesNotMatch(profile, /betrayal|satisfaction|shared/);
});

test('percepção de traição pode ser pulada, e com ameaça nada disso é cobrado', () => {
  const skipped = { ...person('João').answers, 're.betrayal': undefined };
  assert.ok(!buildReport(bank, { answers: skipped }).contradictions.some((c) => c.id === 'couple-doubt'));
  const unsafe = { ...person('João').answers, 're.fear': 'often' };
  assert.ok(!buildReport(bank, { answers: unsafe }).contradictions.some((c) => c.id.startsWith('couple-')));
});

test('contrato sem profissão é apontado como risco de ficar sem renda', () => {
  const report = reportOf('Kátia');
  const [first] = report.contradictions;
  assert.equal(first.id, 'trade-contract-without-profession');
  assert.equal(report.career.dimensions.find((d) => d.id === 'trade').status, 'tension');
  assert.ok(report.career.paths.some((p) => p.id === 'qualify'));
  const has = (changes) => buildReport(bank, { answers: { ...person('Kátia').answers, ...changes } }).contradictions.some((c) => c.id === first.id);
  assert.ok(!has({ 'ca.bond': 'clt' }));
  assert.ok(!has({ 'ca.trade': 'yes' }));
  assert.ok(!has({ 'ca.trade': 'learning' }));
});

test('atrito em casa soma-se à falta de profissão, de prazo e às parcelas', () => {
  const found = conflicts('Kátia');
  assert.ok(found.includes('trade-family-without-profession'));
  assert.ok(found.includes('money-installments-vs-leaving'));
  const has = (changes, id) => buildReport(bank, { answers: { ...person('Kátia').answers, ...changes } }).contradictions.some((c) => c.id === id);
  assert.ok(!has({ 'ca.family_relation': 'good' }, 'trade-family-without-profession'));
  assert.ok(!has({ 'ca.leave_home': 'date' }, 'money-installments-vs-leaving'));
  assert.ok(!has({ 'ca.installments': ['none'], 'ca.vehicle': 'paid' }, 'money-installments-vs-leaving'));
  assert.ok(has({ 'ca.installments': ['none'] }, 'money-installments-vs-leaving'));
});

test('sonho de renda alta é confrontado com o tempo em telas e a base atual', () => {
  const found = conflicts('Lucas');
  assert.ok(found.includes('study-screen-vs-ambition'));
  assert.ok(found.includes('cross-ambition-without-base'));
  const has = (changes) => buildReport(bank, { answers: { ...person('Lucas').answers, ...changes } }).contradictions.some((c) => c.id === 'study-screen-vs-ambition');
  // Quem considera o lazer na medida certa não é cobrado.
  assert.ok(!has({ 'ca.screen_excess': 'no' }));
  assert.ok(!has({ 'ca.screen': 1 }));
  assert.ok(!has({ 'ca.income_goal': 2 }));
});

test('quem quer outro ambiente mas não guarda nada vê isso, e estar solteiro não é problema', () => {
  const found = conflicts('Marcos');
  assert.ok(found.includes('money-home-vs-savings'));
  assert.ok(found.includes('money-games-vs-savings'));
  assert.ok(!found.some((id) => id.startsWith('couple-') || id.startsWith('relationship-')));
  const has = (changes, id) => buildReport(bank, { answers: { ...person('Marcos').answers, ...changes } }).contradictions.some((c) => c.id === id);
  assert.ok(!has({ 'ca.savings': 'reserve' }, 'money-home-vs-savings'));
  assert.ok(!has({ 'ca.home_env': ['fine'] }, 'money-home-vs-savings'));
  assert.ok(!has({ 'ca.leave_home': 'stay' }, 'money-home-vs-savings'));
  assert.ok(!has({ 'ca.spending': ['study'] }, 'money-games-vs-savings'));
});

test('saúde declarada é comparada com os dois extremos de atividade física', () => {
  const found = (changes) => buildReport(bank, { answers: { ...person('Bruno').answers, ...changes } }).contradictions.map((c) => c.id);
  assert.ok(found({ 'id.exercise': 'none' }).includes('health-without-activity'));
  assert.ok(found({ 'id.exercise': 'intense', 'id.exercise_cost': 'yes' }).includes('health-with-excess'));
  // Treinar muito, sem prejuízo, não é apontado.
  assert.ok(!found({ 'id.exercise': 'intense', 'id.exercise_cost': 'no' }).some((id) => id.startsWith('health-')));
  assert.ok(!found({ 'id.exercise': 'none', 'id.health': 2 }).some((id) => id.startsWith('health-')));
  assert.ok(!found({}).some((id) => id.startsWith('health-')));
});

test('renda desejada é cruzada com o caminho que a própria pessoa rejeita', () => {
  const found = (changes) => buildReport(bank, { answers: { ...person('Lucas').answers, ...changes } })
    .contradictions.map((c) => c.id).filter((id) => id.startsWith('income-path-'));
  assert.deepEqual(found({ 'ca.need': ['lead', 'sales'], 'ca.avoid': ['lead'] }), ['income-path-lead']);
  assert.deepEqual(found({ 'ca.need': ['study'], 'ca.avoid': ['none'], 'ca.study': 0 }), ['income-path-study']);
  assert.deepEqual(found({ 'ca.need': ['move'], 'ca.mobility': 'no' }), ['income-path-move']);
  assert.deepEqual(found({ 'ca.need': ['unknown'] }), ['income-path-unknown']);
  // Rejeitar algo que não é necessário não é conflito, nem querer a renda que já tem.
  assert.deepEqual(found({ 'ca.need': ['study'], 'ca.avoid': ['lead'] }), []);
  assert.deepEqual(found({ 'ca.need': ['lead'], 'ca.avoid': ['lead'], 'ca.income_goal': 1 }), []);
});
