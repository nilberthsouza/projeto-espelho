// Coerência profissional e caminhos possíveis, a partir das regras em JSON.
import { evaluate, isAnswered } from './question-engine.js';
import { findContradictions } from './decision-engine.js';

/** Distância entre a renda atual e a desejada, em faixas. null sem dados. */
export function incomeDistance(answers) {
  const current = answers['ca.income'];
  const goal = answers['ca.income_goal'];
  if (!isAnswered(current) || !isAnswered(goal)) return null;
  return goal - current;
}

/**
 * Cada dimensão pode estar em tensão (alguma regra disparou), sem conflito
 * aparente (há dados e nada disparou) ou sem dados suficientes.
 */
export function coherence(career, rules, answers) {
  const fired = findContradictions(rules, answers).filter((rule) => rule.dimension);
  return career.dimensions.map(({ id, label, needs, optionalWhen = {} }) => {
    const known = (q) => isAnswered(answers[q]) || (q in optionalWhen && evaluate(optionalWhen[q], answers));
    const tensions = fired.filter((rule) => rule.dimension === id).map((rule) => rule.title);
    let status = 'insufficient';
    if (tensions.length) status = 'tension';
    else if (needs.every(known)) status = 'clear';
    return { id, label, status, tensions };
  });
}

/** Caminhos cujas condições foram atendidas. Dado ausente não abre caminho. */
export function findPaths(career, answers) {
  return career.paths
    .filter((path) => evaluate(path.when, answers))
    .map(({ when, basedOn, ...path }) => {
      const sources = basedOn.filter((q) => isAnswered(answers[q]));
      return { ...path, sources, confidence: sources.length >= 3 ? 'probable' : 'hypothesis' };
    });
}

export function analyzeCareer(career, rules, questions, answers) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const chosen = (id) => {
    const values = [answers[id]].flat();
    return (byId.get(id)?.options ?? []).filter((o) => values.includes(o.value));
  };
  // Quem quer continuar na área recebe as competências dela.
  const sectorIds = answers['ca.sectors'] ?? (answers['ca.move'] === 'stay' ? [answers['ca.field']] : []);

  return {
    distance: {
      bands: incomeDistance(answers),
      current: chosen('ca.income')[0]?.label ?? null,
      goal: chosen('ca.income_goal')[0]?.label ?? null,
      deadline: chosen('ca.deadline')[0]?.label ?? null
    },
    dimensions: coherence(career, rules, answers),
    paths: findPaths(career, answers),
    sectors: sectorIds.filter((id) => career.sectors[id]).map((id) => career.sectors[id]),
    barriers: chosen('ca.barriers').map(({ label, advice }) => ({ label, advice })),
    limitations: career.limitations
  };
}
