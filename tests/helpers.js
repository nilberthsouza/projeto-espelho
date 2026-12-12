import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(`../assets/data/${name}.json`, import.meta.url), 'utf8'));

export function loadBank() {
  const modules = [read('identity'), read('dreams'), read('career')];
  return {
    questions: modules.flatMap((m) => m.questions),
    indicators: Object.assign({}, ...modules.map((m) => m.indicators)),
    themes: Object.assign({}, ...modules.map((m) => m.themes)),
    career: modules.find((m) => m.career).career,
    rules: read('decisions').rules
  };
}
