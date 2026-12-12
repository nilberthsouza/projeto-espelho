import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { allItems, decodeProfile, encodeProfile, fullProfile, selectGroups, MAX_CODE_LENGTH } from '../assets/js/profile-encoder.js';
import { compareProfiles, similarity } from '../assets/js/compatibility-engine.js';
import { comparisonMarkdown } from '../assets/js/report-generator.js';
import { loadBank, loadCompatibility } from './helpers.js';

const bank = loadBank();
const config = loadCompatibility();
const item = (id) => allItems(config).find((i) => i.id === id);

const answers = {
  'id.direction': 'yes', 'id.values': ['family', 'stability', 'freedom', 'achievement', 'health'],
  'id.stability': 5, 'id.venture': 'no', 'id.hours': '30to45', 'id.family': 5, 'id.ambition': 6,
  'dr.search': ['tech'], 'dr.envy': 'company', 'dr.money': 'study',
  'ca.mode': 'remote', 'ca.mobility': 'yes', 'ca.risk': 'low', 'ca.income': 1, 'ca.income_goal': 4,
  'ca.profession': 'TEXTO-SECRETO', 're.status': 'dating', 're.fear': 'often', 're.trust': 1,
  're.children': 'yes', 're.marriage': 'yes'
};
const profile = fullProfile(config, bank, answers);

const sign = (payload, version = 1) => {
  const body = `ESP${version}.${Buffer.from(payload).toString('base64url')}`;
  return `${body}.${createHash('sha256').update(body).digest().subarray(0, 16).toString('base64url')}`;
};
const rejects = (code, kind) => assert.rejects(decodeProfile(config, bank, code), { code: kind }, String(code).slice(0, 60));

test('a configuração aponta para perguntas, indicadores e alternativas reais', () => {
  const ids = allItems(config).map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const i of allItems(config)) {
    assert.ok(i.label && i.prompt && i.weight > 0, i.id);
    if (i.source === 'indicator') assert.ok(bank.indicators[i.indicator], i.id);
    if (i.question) {
      const options = bank.questions.find((q) => q.id === i.question).options.map((o) => o.value);
      if (i.source === 'choice') assert.deepEqual([...i.order, ...(i.wildcard ? [i.wildcard] : [])].sort(), [...options].sort(), i.id);
    }
  }
});

test('o código não leva texto livre, renda, identificadores nem dados da relação', async () => {
  const code = await encodeProfile(profile);
  const payload = Buffer.from(code.split('.')[1], 'base64url').toString();
  assert.doesNotMatch(payload, /TEXTO-SECRETO|re\.|ca\.|fear|trust|often|income|dating/);
  assert.ok(Object.keys(profile).every((id) => item(id)));
  const sources = allItems(config).map((i) => i.question).filter(Boolean);
  assert.deepEqual(sources.filter((q) => q.startsWith('re.')), ['re.abroad', 're.children', 're.marriage']);
  assert.ok(!sources.some((q) => ['ca.income', 'ca.education', 'ca.location'].includes(q)));
});

test('só os grupos escolhidos entram, e o código volta igual', async () => {
  const chosen = selectGroups(config, profile, ['life']);
  assert.deepEqual(Object.keys(chosen), ['children', 'marriage']);
  assert.deepEqual(await decodeProfile(config, bank, await encodeProfile(chosen)), chosen);
  const code = await encodeProfile(profile);
  assert.equal(await encodeProfile(profile), code);
  assert.deepEqual(await decodeProfile(config, bank, ` ${code.slice(0, 40)}\n${code.slice(40)} `), profile);
  await assert.rejects(encodeProfile({}), { code: 'content' });
});

test('corrupção, versão, tamanho e conteúdo inválido são recusados', async () => {
  const code = await encodeProfile(profile);
  const [prefix, payload, sum] = code.split('.');
  const flipped = (payload[5] === 'A' ? 'B' : 'A');
  await rejects(`${prefix}.${payload.slice(0, 5)}${flipped}${payload.slice(6)}.${sum}`, 'integrity');
  await rejects(code.slice(0, -4), 'integrity');
  await rejects('', 'format');
  await rejects('olá, tudo bem?', 'format');
  await rejects(sign('{"children":"yes"}', 2), 'version');
  await rejects('x'.repeat(MAX_CODE_LENGTH + 1), 'size');
  await rejects(undefined, 'size');
  for (const bad of ['nada', 'null', '[]', '{}', '{"nome":"Ana"}', '{"children":"<img>"}', '{"__proto__":1}',
    '{"trait.risk":101}', '{"trait.risk":"50"}', '{"priorities":["family"]}', '{"themes":["build","build"]}']) {
    await rejects(sign(bad), 'content');
  }
});

test('o código completo cabe no limite', async () => {
  const largest = { ...profile, themes: Object.keys(bank.themes) };
  for (const i of allItems(config)) if (i.source === 'indicator') largest[i.id] = 100;
  assert.ok((await encodeProfile(largest)).length < MAX_CODE_LENGTH);
});

test('similaridade normalizada entre 0 e 1', () => {
  const order = answers['id.values'];
  assert.equal(similarity(item('priorities'), order, order), 1);
  assert.equal(similarity(item('priorities'), order, [...order].reverse()), 0);
  assert.equal(similarity(item('trait.risk'), 0, 100), 0);
  assert.equal(similarity(item('children'), 'yes', 'unsure'), 0.5);
  assert.equal(similarity(item('mode'), 'remote', 'any'), 1);
  assert.equal(similarity(item('themes'), ['build', 'help'], ['build']), 0.5);
});

test('perfis idênticos convergem em tudo', () => {
  const result = compareProfiles(config, bank, profile, profile);
  assert.ok(result.groups.filter((g) => g.compared).every((g) => g.score === 100 && !g.diverge.length));
  assert.deepEqual([result.important, result.questions], [[], []]);
});

test('perfis divergentes destacam o que é importante, sem nota única', () => {
  const other = { ...profile, children: 'no', marriage: 'unsure', 'trait.stability': 0, priorities: [...profile.priorities].reverse() };
  const result = compareProfiles(config, bank, profile, other);
  assert.deepEqual(result.important.map((d) => d.id), ['children', 'trait.stability']);
  assert.equal(result.groups.find((g) => g.id === 'priorities').status, 'far');
  assert.ok(result.questions.length >= 4);
  assert.ok(!('score' in result));
  const markdown = comparisonMarkdown(result);
  assert.match(markdown, /Conversem sobre isto primeiro/);
  assert.match(markdown, /Não é chance de o relacionamento dar certo/);
});

test('perfis incompletos viram dados insuficientes', () => {
  const result = compareProfiles(config, bank, { children: 'yes', 'trait.risk': 50 }, { 'trait.risk': 50 });
  const by = Object.fromEntries(result.groups.map((g) => [g.id, g]));
  assert.equal(by.life.status, 'insufficient');
  assert.equal(by.life.score, null);
  assert.equal(by.traits.fewData, true);
  assert.deepEqual(result.questions, [item('children').prompt]);
});
