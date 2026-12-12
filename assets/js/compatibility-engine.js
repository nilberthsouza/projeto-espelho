// Compara dois perfis por dimensão. Nunca devolve uma nota única.
import { allItems } from './profile-encoder.js';

const CONVERGENCE = 0.65;

/** Vetor normalizado (0 a 1) de um valor; a similaridade é 1 menos a distância. */
export function similarity(item, a, b) {
  if (item.source === 'indicator') return 1 - Math.abs(a - b) / 100;

  if (item.source === 'themes') {
    const union = new Set([...a, ...b]);
    return a.filter((t) => b.includes(t)).length / union.size;
  }

  if (item.source === 'ranking') {
    // Distância de posições, dividida pela maior possível (ordem invertida).
    const distance = a.reduce((sum, value, i) => sum + Math.abs(i - b.indexOf(value)), 0);
    return 1 - distance / Math.floor((a.length * a.length) / 2);
  }

  if (a === b || a === item.wildcard || b === item.wildcard) return 1;
  return 1 - Math.abs(item.order.indexOf(a) - item.order.indexOf(b)) / (item.order.length - 1);
}

export function describeValue(item, value, bank) {
  if (item.source === 'indicator') return `${value}/100`;
  if (item.source === 'themes') return value.map((id) => bank.themes[id].label).join(', ');
  const labels = new Map(bank.questions.find((q) => q.id === item.question).options.map((o) => [o.value, o.label]));
  return item.source === 'ranking' ? value.map((v) => labels.get(v)).join(' › ') : labels.get(value);
}

const statusOf = (score) => {
  if (score === null) return 'insufficient';
  if (score >= 70) return 'near';
  return score >= 40 ? 'some' : 'far';
};

export function compareProfiles(config, bank, mine, theirs) {
  const has = (profile, id) => profile[id] !== undefined;
  const important = [];
  const questions = [];

  const groups = config.groups.map((group) => {
    const converge = [];
    const diverge = [];
    let total = 0;
    let weights = 0;

    for (const item of group.items) {
      if (!has(mine, item.id) || !has(theirs, item.id)) {
        // Tema decisivo que só um respondeu também merece conversa.
        if (item.importantAt === 0 && (has(mine, item.id) || has(theirs, item.id))) questions.push(item.prompt);
        continue;
      }
      const value = similarity(item, mine[item.id], theirs[item.id]);
      total += value * item.weight;
      weights += item.weight;

      const detail = {
        id: item.id,
        label: item.label,
        mine: describeValue(item, mine[item.id], bank),
        theirs: describeValue(item, theirs[item.id], bank)
      };
      if (value >= CONVERGENCE) converge.push(detail);
      else {
        diverge.push(detail);
        questions.push(item.prompt);
      }
      // Não se dilui na média da dimensão.
      if (item.importantAt !== undefined && value <= item.importantAt + 1e-9) important.push(detail);
    }

    const compared = converge.length + diverge.length;
    const score = weights ? Math.round((total / weights) * 100) : null;
    return {
      id: group.id,
      label: group.label,
      score,
      status: statusOf(score),
      compared,
      total: group.items.length,
      fewData: compared > 0 && compared < group.items.length / 2,
      converge,
      diverge
    };
  });

  return {
    groups,
    important,
    questions,
    comparedCount: groups.reduce((sum, g) => sum + g.compared, 0),
    totalCount: allItems(config).length,
    limitations: config.limitations
  };
}
