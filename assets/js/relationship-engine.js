// Segurança, dimensões e diagnósticos de relacionamento, a partir das regras em JSON.
import { evaluate, isAnswered } from './question-engine.js';
import { findContradictions } from './decision-engine.js';

/** Sinais de violência ou coerção. Um único sinal já ativa o protocolo. */
export function assessSafety(config, answers) {
  const { signals, ...content } = config.safety;
  const fired = signals.filter((signal) => evaluate(signal.when, answers));
  return {
    ...content,
    active: fired.length > 0,
    isUrgent: fired.some((signal) => signal.urgent),
    signals: fired.map((signal) => signal.label)
  };
}

/**
 * Com o protocolo de segurança ativo, as contradições sobre a relação saem de
 * cena: não faz sentido pedir que a pessoa concilie ou converse.
 */
export function applicableRules(config, rules, answers) {
  if (!config || !assessSafety(config, answers).active) return rules;
  return rules.filter((rule) => rule.topic !== 'relationship');
}

export const relationshipContradictions = (config, rules, answers) =>
  findContradictions(applicableRules(config, rules, answers), answers);

/**
 * Com sinais de risco, devolve apenas o protocolo de segurança: nenhuma
 * sugestão de conversa ou ajuste é apresentada.
 */
export function analyzeRelationship(config, answers) {
  const safety = assessSafety(config, answers);
  const base = { safety, dimensions: [], findings: [], broad: null, limitations: config.limitations };
  if (safety.active || !isAnswered(answers['re.status']) || answers['re.status'] === 'none') return base;

  const findings = config.findings
    .filter((finding) => evaluate(finding.when, answers))
    .map(({ when, basedOn, ...finding }) => {
      const sources = basedOn.filter((q) => isAnswered(answers[q]));
      return { ...finding, sources, confidence: sources.length >= 2 ? 'probable' : 'hypothesis' };
    });

  const dimensions = config.dimensions
    .filter((dimension) => evaluate(dimension.when, answers))
    .map(({ id, label, needs }) => {
      let status = 'insufficient';
      if (findings.some((f) => f.dimension === id)) status = 'attention';
      else if (needs.every((q) => isAnswered(answers[q]))) status = 'clear';
      return { id, label, status };
    });

  const attention = dimensions.filter((d) => d.status === 'attention').length;
  const broad = attention >= config.broad.minimum
    ? { title: config.broad.title, text: config.broad.text }
    : null;

  return { ...base, dimensions, findings, broad };
}
