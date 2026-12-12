// Controla perguntas, condições e ramificações. Não conhece a interface.

export const TYPES = ['single', 'comparison', 'multiple', 'scale', 'agreement', 'text', 'ranking', 'number'];
export const LEVELS = ['short', 'medium', 'full'];
export const NUMBER_LIMIT = 10_000_000;
const CHOICE_TYPES = ['single', 'comparison', 'multiple', 'ranking'];
const OPERATORS = ['eq', 'neq', 'in', 'includes', 'gte', 'lte', 'answered'];
export const TEXT_LIMIT = 500;

export function isAnswered(value) {
  if (value === undefined || value === null) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') return value.trim().length > 0;
  return true;
}

export function evaluate(condition, answers) {
  if (!condition) return true;
  if (condition.all) return condition.all.every((c) => evaluate(c, answers));
  if (condition.any) return condition.any.some((c) => evaluate(c, answers));

  let value = answers[condition.q];
  if (!isAnswered(value)) return false;
  // "minus" compara a distância entre duas respostas numéricas.
  if (condition.minus) {
    const other = answers[condition.minus];
    if (typeof value !== 'number' || typeof other !== 'number') return false;
    value -= other;
  }
  if ('eq' in condition) return value === condition.eq;
  if ('neq' in condition) return value !== condition.neq;
  if ('in' in condition) return condition.in.includes(value);
  if ('includes' in condition) return Array.isArray(value) && value.includes(condition.includes);
  if ('gte' in condition) return typeof value === 'number' && value >= condition.gte;
  if ('lte' in condition) return typeof value === 'number' && value <= condition.lte;
  return condition.answered === true;
}

export function scaleRange(question) {
  if (question.type === 'agreement') return { min: 1, max: 5 };
  return { min: question.scale.min, max: question.scale.max };
}

export function validateAnswer(question, value) {
  if (!isAnswered(value)) return !question.required;
  const values = (question.options ?? []).map((o) => o.value);
  switch (question.type) {
    case 'single':
    case 'comparison':
      return values.includes(value);
    case 'multiple':
      return Array.isArray(value)
        && value.every((v) => values.includes(v))
        && new Set(value).size === value.length
        && value.length <= (question.max ?? values.length);
    case 'ranking':
      return Array.isArray(value)
        && value.length === values.length
        && new Set(value).size === values.length
        && value.every((v) => values.includes(v));
    case 'scale':
    case 'agreement': {
      const { min, max } = scaleRange(question);
      return Number.isInteger(value) && value >= min && value <= max;
    }
    case 'number':
      return Number.isFinite(value) && value > 0 && value <= NUMBER_LIMIT;
    case 'text':
      return typeof value === 'string' && value.length <= TEXT_LIMIT;
    default:
      return false;
  }
}

/**
 * Perguntas da versão escolhida. Entram também as que já foram respondidas e as
 * que uma resposta anterior pede para aprofundar.
 */
export function questionsFor(questions, level, answers) {
  const limit = LEVELS.indexOf(level);
  return questions.filter((q) => LEVELS.indexOf(q.level ?? 'full') <= limit
    || isAnswered(answers[q.id])
    || (q.deepenIf !== undefined && evaluate(q.deepenIf, answers)));
}

function followUpsOf(question, value) {
  const ids = [...(question.next ?? [])];
  const selected = Array.isArray(value) ? value : [value];
  for (const option of question.options ?? []) {
    if (selected.includes(option.value)) ids.push(...(option.next ?? []));
  }
  return ids;
}

/**
 * Calcula o caminho atual. Respostas de perguntas que deixaram de ser
 * visíveis são ignoradas, então voltar e mudar uma resposta é seguro.
 */
export function resolvePath(questions, answers) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const path = [];
  const active = {};
  const seen = new Set();

  const visit = (question) => {
    if (!question || seen.has(question.id) || !evaluate(question.showIf, active)) return;
    seen.add(question.id);
    path.push(question);
    const value = answers[question.id];
    if (!isAnswered(value) || !validateAnswer(question, value)) return;
    active[question.id] = value;
    for (const id of followUpsOf(question, value)) visit(byId.get(id));
  };

  for (const question of questions) {
    if (!question.followUp) visit(question);
  }
  return { path, answers: active };
}

export function progress(questions, answers, currentIndex) {
  const { path } = resolvePath(questions, answers);
  if (path.length === 0) return 0;
  return Math.round((Math.min(currentIndex, path.length) / path.length) * 100);
}

function leaves(condition) {
  if (!condition) return [];
  const group = condition.all ?? condition.any;
  return group ? group.flatMap(leaves) : [condition];
}

export function checkCondition(condition, known, owner, errors) {
  for (const leaf of leaves(condition)) {
    const target = known.get(leaf.q);
    if (!target) {
      errors.push(`${owner}: condição usa pergunta inexistente ou posterior "${leaf.q}"`);
      continue;
    }
    if (leaf.minus && !known.has(leaf.minus)) {
      errors.push(`${owner}: condição usa pergunta inexistente ou posterior "${leaf.minus}"`);
    }
    const operator = OPERATORS.find((op) => op in leaf);
    if (!operator) errors.push(`${owner}: condição sem operador`);
    const expected = operator === 'in' ? leaf.in : ['eq', 'neq', 'includes'].includes(operator) ? [leaf[operator]] : [];
    for (const value of expected) {
      if (target.options && !target.options.some((o) => o.value === value)) {
        errors.push(`${owner}: "${leaf.q}" não tem a alternativa "${value}"`);
      }
    }
  }
}

/**
 * Integridade do banco de perguntas. Como condições e ramificações só podem
 * apontar para perguntas anteriores/posteriores (nessa ordem), não há ciclos.
 */
export function validateQuestions(questions) {
  const errors = [];
  const known = new Map();
  const position = new Map(questions.map((q, i) => [q.id, i]));
  const referenced = new Set();

  questions.forEach((question, index) => {
    const { id, type, text, options } = question;
    if (!id) errors.push(`pergunta ${index}: sem id`);
    if (known.has(id)) errors.push(`${id}: id duplicado`);
    if (!text) errors.push(`${id}: sem texto`);
    if (!TYPES.includes(type)) errors.push(`${id}: tipo desconhecido "${type}"`);
    if (CHOICE_TYPES.includes(type)) {
      if (!options || options.length < 2) errors.push(`${id}: precisa de 2 ou mais alternativas`);
      else if (new Set(options.map((o) => o.value)).size !== options.length) errors.push(`${id}: alternativas repetidas`);
    }
    if (type === 'scale' && !(question.scale && question.scale.min < question.scale.max)) {
      errors.push(`${id}: escala inválida`);
    }
    checkCondition(question.showIf, known, id, errors);
    checkCondition(question.deepenIf, known, id, errors);
    if (question.level && !LEVELS.includes(question.level)) errors.push(`${id}: versão desconhecida "${question.level}"`);

    const nextIds = [...(question.next ?? []), ...(options ?? []).flatMap((o) => o.next ?? [])];
    for (const nextId of nextIds) {
      referenced.add(nextId);
      if (!position.has(nextId)) errors.push(`${id}: ramificação para pergunta inexistente "${nextId}"`);
      else if (position.get(nextId) <= index) errors.push(`${id}: ramificação circular para "${nextId}"`);
    }
    known.set(id, question);
  });

  for (const question of questions) {
    if (question.followUp && !referenced.has(question.id)) {
      errors.push(`${question.id}: aprofundamento sem caminho até ele`);
    }
  }
  return errors;
}
