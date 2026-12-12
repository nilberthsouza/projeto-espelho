import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(`../assets/data/${name}.json`, import.meta.url), 'utf8'));

export function loadBank() {
  const modules = [read('identity'), read('dreams'), read('career'), read('relationships')];
  return {
    questions: modules.flatMap((m) => m.questions),
    indicators: Object.assign({}, ...modules.map((m) => m.indicators)),
    themes: Object.assign({}, ...modules.map((m) => m.themes)),
    career: modules.find((m) => m.career).career,
    relationships: modules.find((m) => m.relationships).relationships,
    rules: read('decisions').rules
  };
}

export const loadCompatibility = () => read('compatibility');

export const loadFutures = () => read('futures');
export const loadModule = (name) => read(name);
