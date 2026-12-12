// Cenários condicionais: troca respostas hipotéticas e mostra o que muda nas regras.
import { evaluate, resolvePath } from './question-engine.js';
import { relationshipContradictions } from './relationship-engine.js';
import { findPaths } from './career-engine.js';

export function availableScenarios(config, bank, rawAnswers) {
  const { answers } = resolvePath(bank.questions, rawAnswers ?? {});
  return config.scenarios.filter((scenario) => evaluate(scenario.when, answers));
}

function snapshot(bank, rawAnswers) {
  const { answers } = resolvePath(bank.questions, rawAnswers);
  const tensions = relationshipContradictions(bank.relationships, bank.rules, answers);
  const paths = bank.career ? findPaths(bank.career, answers) : [];
  return { tensions, paths };
}

const minus = (list, other) => list.filter((a) => !other.some((b) => b.id === a.id));
const names = (list, key) => list.map((item) => item[key]);

/** Compara o hoje com a hipótese. As respostas recebidas não são alteradas. */
export function simulate(config, bank, rawAnswers, scenarioIds) {
  const chosen = availableScenarios(config, bank, rawAnswers).filter((s) => scenarioIds.includes(s.id));
  const hypothetical = Object.assign({}, rawAnswers, ...chosen.map((s) => s.changes));
  const before = snapshot(bank, rawAnswers ?? {});
  const after = snapshot(bank, hypothetical);

  return {
    scenarios: chosen.map(({ label, gain, cost, needs }) => ({ label, gain, cost, needs })),
    resolved: names(minus(before.tensions, after.tensions), 'title'),
    created: names(minus(after.tensions, before.tensions), 'title'),
    remaining: names(after.tensions.filter((a) => before.tensions.some((b) => b.id === a.id)), 'title'),
    opened: names(minus(after.paths, before.paths), 'label'),
    closed: names(minus(before.paths, after.paths), 'label'),
    limitations: config.limitations
  };
}
