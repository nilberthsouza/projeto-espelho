// Calcula indicadores (0–100) com nível de confiança. Nunca há nota única.
import { isAnswered, scaleRange } from './question-engine.js';

const CONTRADICTION_SPREAD = 0.6;

const clamp = (n) => Math.min(1, Math.max(0, n));
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

/** Evidências de uma resposta: { indicador: valor entre 0 e 1 }. */
export function evidenceOf(question, value) {
  if (!isAnswered(value)) return {};

  if (question.type === 'scale' || question.type === 'agreement') {
    const { min, max } = scaleRange(question);
    const position = clamp((value - min) / (max - min));
    return Object.fromEntries(
      Object.entries(question.indicators ?? {}).map(([key, direction]) => [
        key,
        direction < 0 ? 1 - position : position
      ])
    );
  }

  const selected = Array.isArray(value) ? value : [value];
  const collected = {};
  for (const option of question.options ?? []) {
    if (!selected.includes(option.value)) continue;
    for (const [key, effect] of Object.entries(option.effects ?? {})) {
      (collected[key] ??= []).push(clamp(effect));
    }
  }
  return Object.fromEntries(Object.entries(collected).map(([key, list]) => [key, mean(list)]));
}

export function computeIndicators(definitions, questions, answers) {
  const evidence = {};
  for (const question of questions) {
    const weight = question.weight ?? 1;
    for (const [key, value] of Object.entries(evidenceOf(question, answers[question.id]))) {
      (evidence[key] ??= []).push({ value, weight, questionId: question.id });
    }
  }

  return Object.entries(definitions).map(([id, definition]) => {
    const list = (evidence[id] ?? []).filter((e) => e.weight > 0);
    if (list.length === 0) {
      return { id, ...definition, score: null, status: 'insufficient', confidence: null, evidence: [] };
    }
    const totalWeight = list.reduce((sum, e) => sum + e.weight, 0);
    const score = Math.round((list.reduce((sum, e) => sum + e.value * e.weight, 0) / totalWeight) * 100);
    const values = list.map((e) => e.value);
    const conflicting = Math.max(...values) - Math.min(...values) > CONTRADICTION_SPREAD;
    return {
      id,
      ...definition,
      score,
      status: conflicting ? 'contradictory' : 'ok',
      confidence: !conflicting && list.length > 1 ? 'probable' : 'hypothesis',
      evidence: list.map((e) => e.questionId)
    };
  });
}

/** Temas de aspiração: só viram hipótese com sinais em 2+ perguntas. */
export function detectThemes(themes, questions, answers, minimum = 2) {
  return Object.entries(themes)
    .map(([id, theme]) => {
      const sources = questions
        .filter((question) => {
          const value = answers[question.id];
          if (!isAnswered(value) || question.type === 'ranking') return false;
          const selected = Array.isArray(value) ? value : [value];
          return (question.options ?? []).some((o) => selected.includes(o.value) && o.themes?.includes(id));
        })
        .map((q) => q.id);
      return { id, ...theme, sources };
    })
    .filter((theme) => theme.sources.length >= minimum)
    .sort((a, b) => b.sources.length - a.sources.length || a.id.localeCompare(b.id));
}
