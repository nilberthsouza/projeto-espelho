// Perfil compartilhável: só valores estruturados, nunca texto livre ou identificadores.
import { resolvePath } from './question-engine.js';
import { computeIndicators, detectThemes } from './scoring-engine.js';

export const CODE_VERSION = 1;
export const MAX_CODE_LENGTH = 2000;

export const CODE_ERRORS = {
  size: 'O texto é grande demais para ser um código do Espelho.',
  format: 'Isto não parece um código do Espelho. Confira se copiou tudo.',
  version: 'Este código foi gerado por outra versão do Espelho. Peça um novo.',
  integrity: 'O código está incompleto ou foi alterado. Peça para copiarem de novo.',
  content: 'O código não traz dados que esta versão entenda.'
};

export class CodeError extends Error {
  constructor(code) {
    super(CODE_ERRORS[code]);
    this.code = code;
  }
}

export const allItems = (config) => config.groups.flatMap((g) => g.items);

/** Todos os valores compartilháveis que as respostas permitem calcular. */
export function fullProfile(config, bank, rawAnswers) {
  const { path, answers } = resolvePath(bank.questions, rawAnswers ?? {});
  const answered = path.filter((q) => q.id in answers);
  const scores = new Map(computeIndicators(bank.indicators, answered, answers).map((i) => [i.id, i.score]));
  const themes = detectThemes(bank.themes, answered, answers).map((t) => t.id).sort();

  const read = (item) => {
    if (item.source === 'indicator') return scores.get(item.indicator) ?? undefined;
    if (item.source === 'themes') return themes.length ? themes : undefined;
    return answers[item.question];
  };

  const profile = {};
  for (const item of allItems(config)) {
    const value = read(item);
    if (value !== undefined) profile[item.id] = value;
  }
  return profile;
}

/** Só os grupos escolhidos pela pessoa entram no código. */
export function selectGroups(config, profile, groupIds) {
  const allowed = new Set(config.groups.filter((g) => groupIds.includes(g.id)).flatMap((g) => g.items.map((i) => i.id)));
  return Object.fromEntries(Object.entries(profile).filter(([id]) => allowed.has(id)));
}

const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64 = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** SHA-256 só detecta corrupção: não assina nem esconde o conteúdo. */
async function checksum(text) {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return toBase64(new Uint8Array(digest).slice(0, 16));
}

export async function encodeProfile(profile) {
  if (!Object.keys(profile).length) throw new CodeError('content');
  const body = `ESP${CODE_VERSION}.${toBase64(new TextEncoder().encode(JSON.stringify(profile)))}`;
  return `${body}.${await checksum(body)}`;
}

function isSubset(values, allowed) {
  return Array.isArray(values) && new Set(values).size === values.length && values.every((v) => allowed.includes(v));
}

/** O código vem de fora: cada campo é conferido contra o que o app conhece. */
function validValue(item, value, bank) {
  if (item.source === 'indicator') return Number.isInteger(value) && value >= 0 && value <= 100;
  if (item.source === 'themes') return isSubset(value, Object.keys(bank.themes)) && value.length > 0;
  const options = bank.questions.find((q) => q.id === item.question).options.map((o) => o.value);
  if (item.source === 'ranking') return isSubset(value, options) && value.length === options.length;
  return options.includes(value);
}

export async function decodeProfile(config, bank, input) {
  if (typeof input !== 'string' || input.length > MAX_CODE_LENGTH * 2) throw new CodeError('size');
  // Aplicativos de mensagem quebram linhas, inserem caracteres invisíveis e
  // as pessoas copiam junto aspas ou o texto em volta.
  const text = input.replace(/[\s\u200B-\u200D\u2060\uFEFF]+/g, '');
  if (text.length > MAX_CODE_LENGTH) throw new CodeError('size');

  // A soma tem sempre 22 caracteres; o que vier depois não faz parte do código.
  const match = /ESP(\d+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]{1,22})/.exec(text);
  if (!match || /ESP\d+\./.test(text.slice(match.index + match[0].length))) throw new CodeError('format');
  const [, version, payload, sum] = match;
  if (Number(version) !== CODE_VERSION) throw new CodeError('version');
  if (await checksum(`ESP${version}.${payload}`) !== sum) throw new CodeError('integrity');

  let data;
  try {
    data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(fromBase64(payload)));
  } catch {
    throw new CodeError('content');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new CodeError('content');

  const items = new Map(allItems(config).map((i) => [i.id, i]));
  const entries = Object.entries(data);
  if (!entries.length || !entries.every(([id, value]) => items.has(id) && validValue(items.get(id), value, bank))) {
    throw new CodeError('content');
  }
  return Object.fromEntries(entries);
}
