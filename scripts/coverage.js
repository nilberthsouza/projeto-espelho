// Mede, pelo grafo de condições e ramificações, quantos percursos distintos o banco permite.
import { readFileSync } from 'node:fs';
import { evaluate, resolvePath } from '../assets/js/question-engine.js';

const conditionLeaves = (condition) => {
  if (!condition) return [];
  const group = condition.all ?? condition.any;
  return group ? group.flatMap(conditionLeaves) : [condition];
};

const branchesOf = (question) => [...(question.next ?? []), ...(question.options ?? []).flatMap((o) => o.next ?? [])];

/** Junta as perguntas que se influenciam: grupos separados multiplicam os percursos. */
function components(questions) {
  const parent = new Map(questions.map((q) => [q.id, q.id]));
  const root = (id) => (parent.get(id) === id ? id : root(parent.get(id)));
  const join = (a, b) => parent.set(root(a), root(b));
  for (const question of questions) {
    for (const leaf of conditionLeaves(question.showIf)) {
      join(question.id, leaf.q);
      if (leaf.minus) join(question.id, leaf.minus);
    }
    for (const id of branchesOf(question)) join(question.id, id);
  }
  const groups = new Map();
  for (const question of questions) {
    const key = root(question.id);
    groups.set(key, [...(groups.get(key) ?? []), question]);
  }
  return [...groups.values()];
}

/** Uma resposta por comportamento: só importa variar o que muda o caminho. */
function representatives(question, conditions) {
  const options = question.options ?? [];
  let values;
  if (question.type === 'agreement') values = [1, 2, 3, 4, 5];
  else if (question.type === 'scale') {
    values = Array.from({ length: question.scale.max - question.scale.min + 1 }, (_, i) => question.scale.min + i);
  } else if (question.type === 'text') values = ['texto'];
  else if (question.type === 'number') values = [1000];
  else if (question.type === 'ranking') values = [options.map((o) => o.value)];
  else if (question.type === 'multiple') values = options.map((o) => [o.value]);
  else values = options.map((o) => o.value);
  // Em comparações entre duas respostas, cada valor pode mudar o resultado.
  if (conditions.some((c) => c.minus && (c.q === question.id || c.minus === question.id))) return values;
  const effect = (value) => JSON.stringify([
    conditions.filter((c) => c.q === question.id).map((c) => evaluate(c, { [question.id]: value })),
    [value].flat().flatMap((v) => options.find((o) => o.value === v)?.next ?? [])
  ]);
  return [...new Map(values.map((value) => [effect(value), value])).values()];
}

export function coverage(questions) {
  const conditions = questions.flatMap((q) => conditionLeaves(q.showIf));
  const reached = new Set();
  let paths = 1;

  for (const group of components(questions)) {
    const found = new Set();
    const walk = (answers) => {
      const path = resolvePath(group, answers).path;
      const next = path.find((q) => !(q.id in answers));
      if (!next) {
        path.forEach((q) => reached.add(q.id));
        found.add(path.map((q) => q.id).join());
        return;
      }
      for (const value of representatives(next, conditions)) walk({ ...answers, [next.id]: value });
    };
    walk({});
    paths *= found.size;
  }

  return {
    questions: questions.length,
    conditional: questions.filter((q) => q.showIf || q.followUp).length,
    paths,
    unreachable: questions.filter((q) => !reached.has(q.id)).map((q) => q.id)
  };
}

export const MODULE_FILES = ['identity', 'dreams', 'career', 'relationships'];

if (process.argv[1]?.endsWith('coverage.js')) {
  const load = (name) => JSON.parse(readFileSync(new URL(`../assets/data/${name}.json`, import.meta.url), 'utf8'));
  for (const name of MODULE_FILES) {
    const result = coverage(load(name).questions);
    console.log(`${name}: ${result.questions} perguntas, ${result.conditional} condicionais, `
      + `${result.paths.toLocaleString('pt-BR')} percursos distintos, ${result.unreachable.length} inalcançáveis`);
  }
}
