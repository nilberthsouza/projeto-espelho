// Executa regras declarativas sobre as respostas e detecta contradições.
import { evaluate, checkCondition } from './question-engine.js';

/**
 * Devolve as contradições aparentes. Uma contradição nunca invalida uma
 * resposta: ela só é apresentada para o usuário investigar.
 * Regras com dados ausentes não disparam.
 */
export function findContradictions(rules, answers) {
  return rules
    .filter((rule) => evaluate(rule.when, answers))
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || a.id.localeCompare(b.id));
}

export const RESOLUTIONS = [
  { value: 'temporary', label: 'É uma fase, e sei quando ela termina', status: 'explained' },
  { value: 'coexist', label: 'As duas coisas cabem juntas, e sei como', status: 'explained' },
  { value: 'revise', label: 'Talvez minha prioridade seja outra', status: 'revising' },
  { value: 'open', label: 'Ainda não sei como conciliar', status: 'open' }
];

export function resolutionStatus(choice) {
  return RESOLUTIONS.find((r) => r.value === choice)?.status ?? 'pending';
}

export function validateRules(rules, questions) {
  const errors = [];
  const known = new Map(questions.map((q) => [q.id, q]));
  const ids = new Set();
  for (const rule of rules) {
    if (ids.has(rule.id)) errors.push(`${rule.id}: regra duplicada`);
    ids.add(rule.id);
    if (!rule.title || !rule.question || !rule.evidence?.length) errors.push(`${rule.id}: regra incompleta`);
    checkCondition(rule.when, known, rule.id, errors);
    for (const id of rule.evidence ?? []) {
      if (!known.has(id)) errors.push(`${rule.id}: evidência inexistente "${id}"`);
    }
  }
  return errors;
}
