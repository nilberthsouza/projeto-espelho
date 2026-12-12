import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReport, toMarkdown } from '../assets/js/report-generator.js';
import { loadBank } from './helpers.js';

const bank = loadBank();

test('relatório vazio declara dados insuficientes', () => {
  const report = buildReport(bank, {});
  assert.equal(report.answeredCount, 0);
  assert.equal(report.unanswered.length, Object.keys(bank.indicators).length);
  assert.deepEqual(report.hypotheses, []);
});

test('relatório reúne prioridades, hipóteses com evidência e contradições', () => {
  const report = buildReport(bank, {
    answers: {
      'id.values': ['freedom', 'family', 'stability', 'achievement', 'health'],
      'id.stability': 5,
      'id.venture': 'yes',
      'dr.envy': 'company',
      'dr.money': 'project',
      'dr.remember': 'built',
      'dr.flow': 'compose',
      'dr.abandoned': 'no',
      'dr.judged': 'risk'
    },
    resolutions: { 'stability-vs-venture': { choice: 'open', note: 'pensar' } }
  });
  assert.equal(report.priorities[0], 'Liberdade');
  assert.equal(report.hypotheses[0].id, 'build');
  assert.equal(report.hypotheses[0].confidence, 'probable');
  assert.equal(report.hypotheses[0].evidence.length, 5);
  assert.equal(report.contradictions[0].status, 'open');
  const markdown = toMarkdown(report);
  assert.match(markdown, /Construir algo próprio/);
  assert.match(markdown, /Sua anotação: pensar/);
});
