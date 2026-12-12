// Monta o relatório individual (objeto) e sua exportação em Markdown.
import { resolvePath } from './question-engine.js';
import { computeIndicators, detectThemes } from './scoring-engine.js';
import { findContradictions, resolutionStatus, RESOLUTIONS } from './decision-engine.js';
import { analyzeCareer } from './career-engine.js';

export const CONFIDENCE_LABELS = { certain: 'Certo', probable: 'Provável', hypothesis: 'Hipótese' };
export const STATUS_LABELS = {
  explained: 'Explicada por você',
  revising: 'Prioridade em revisão',
  open: 'Em aberto',
  pending: 'Ainda não investigada'
};

const DIMENSION_LABELS = {
  tension: 'em tensão',
  clear: 'sem conflito aparente',
  insufficient: 'dados insuficientes'
};

export function distanceText({ bands, current, goal, deadline }) {
  if (bands === null) return 'Sem a renda atual e a desejada, não dá para medir a distância até o objetivo.';
  const size = bands > 0
    ? `${bands} ${bands === 1 ? 'faixa' : 'faixas'} de renda acima da atual`
    : 'o objetivo não está acima da sua faixa atual';
  return `Hoje: ${current}. Objetivo: ${goal}${deadline ? `, no prazo “${deadline.toLowerCase()}”` : ''}. Distância: ${size}.`;
}

export function answerLabel(question, value) {
  if (question.options) {
    const labels = new Map(question.options.map((o) => [o.value, o.label]));
    const list = (Array.isArray(value) ? value : [value]).map((v) => labels.get(v) ?? v);
    return list.join(question.type === 'ranking' ? ' › ' : ', ');
  }
  if (question.type === 'agreement') return `${value} de 5 (concordância)`;
  if (question.type === 'scale') return `${value} de ${question.scale.max}`;
  return String(value);
}

export function buildReport(bank, state) {
  const { path, answers } = resolvePath(bank.questions, state.answers ?? {});
  const byId = new Map(path.map((q) => [q.id, q]));
  const answered = path.filter((q) => q.id in answers);
  const declared = (id) => ({
    question: byId.get(id).text,
    answer: answerLabel(byId.get(id), answers[id])
  });

  const priorities = answered
    .filter((q) => q.type === 'ranking' && q.role === 'priorities')
    .flatMap((q) => answers[q.id].map((v) => q.options.find((o) => o.value === v).label));

  const indicators = computeIndicators(bank.indicators, answered, answers);

  const hypotheses = detectThemes(bank.themes, answered, answers).map((theme) => ({
    id: theme.id,
    label: theme.label,
    text: theme.hypothesis,
    confidence: theme.sources.length >= 3 ? 'probable' : 'hypothesis',
    feedback: state.feedback?.[theme.id] ?? null,
    evidence: theme.sources.map(declared)
  }));

  const contradictions = findContradictions(bank.rules, answers).map((rule) => {
    const resolution = state.resolutions?.[rule.id] ?? {};
    return {
      id: rule.id,
      title: rule.title,
      question: rule.question,
      status: resolutionStatus(resolution.choice),
      choice: RESOLUTIONS.find((r) => r.value === resolution.choice)?.label ?? null,
      note: resolution.note ?? '',
      evidence: rule.evidence.filter((id) => id in answers).map(declared)
    };
  });

  const careerStarted = bank.career && answered.some((q) => q.id.startsWith('ca.'));
  const career = careerStarted ? analyzeCareer(bank.career, bank.rules, path, answers) : null;
  for (const item of career?.paths ?? []) item.evidence = item.sources.map(declared);

  return {
    career,
    answeredCount: answered.length,
    totalCount: path.length,
    priorities,
    indicators,
    hypotheses,
    contradictions,
    words: answered.filter((q) => q.type === 'text').map((q) => declared(q.id)),
    unanswered: indicators.filter((i) => i.status === 'insufficient').map((i) => i.label)
  };
}

function careerMarkdown(career) {
  const lines = ['', '## Carreira', '', distanceText(career.distance), '', '### O plano fecha?', ''];
  for (const d of career.dimensions) {
    const tensions = d.tensions.length ? ` (${d.tensions.join('; ')})` : '';
    lines.push(`- ${d.label}: ${DIMENSION_LABELS[d.status]}${tensions}`);
  }
  lines.push('', '### Caminhos possíveis', '');
  if (!career.paths.length) lines.push('Dados insuficientes para sugerir caminhos.');
  for (const p of career.paths) {
    lines.push(
      `#### ${p.label} (${CONFIDENCE_LABELS[p.confidence]})`, '',
      p.summary, '',
      `- Cenário: ${p.scenario}`,
      `- Competências: ${p.skills.join('; ')}`,
      `- Barreiras: ${p.barriers.join('; ')}`,
      `- Formação: ${p.training}`,
      `- Transição: ${p.transition}`,
      `- Riscos: ${p.risks.join('; ')}`, ''
    );
  }
  if (career.sectors.length) {
    lines.push('### Competências por setor', '');
    for (const s of career.sectors) lines.push(`- **${s.label}**: ${s.skills.join('; ')}. ${s.training}`);
  }
  if (career.barriers.length) {
    lines.push('', '### O que te trava', '');
    for (const b of career.barriers) lines.push(`- ${b.label}: ${b.advice}`);
  }
  lines.push('', '### Limites desta leitura', '', ...career.limitations.map((item) => `- ${item}`));
  return lines;
}

export function toMarkdown(report) {
  const lines = ['# Projeto Espelho — meu relatório', ''];
  lines.push(`Perguntas respondidas: ${report.answeredCount} de ${report.totalCount}.`, '');
  if (report.priorities.length) {
    lines.push('## Prioridades declaradas (Certo)', '');
    report.priorities.forEach((p, i) => lines.push(`${i + 1}. ${p}`));
    lines.push('');
  }
  if (report.indicators.length) lines.push('## Indicadores', '');
  for (const i of report.indicators) {
    lines.push(i.score === null
      ? `- ${i.label}: dados insuficientes`
      : `- ${i.label}: ${i.score}/100 (${CONFIDENCE_LABELS[i.confidence]}${i.status === 'contradictory' ? ', sinais contraditórios' : ''})`);
  }
  if (report.hypotheses.length) {
    lines.push('', '## Hipóteses para refletir', '');
    for (const h of report.hypotheses) {
      lines.push(`- **${h.label}** (${CONFIDENCE_LABELS[h.confidence]}): ${h.text}`);
      if (h.feedback) lines.push(`  - Sua avaliação: ${h.feedback === 'yes' ? 'faz sentido' : 'não faz sentido'}`);
    }
  }
  if (report.contradictions.length) {
    lines.push('', '## Possíveis contradições', '');
    for (const c of report.contradictions) {
      lines.push(`- **${c.title}** — ${STATUS_LABELS[c.status]}. ${c.question}`);
      if (c.note) lines.push(`  - Sua anotação: ${c.note}`);
    }
  }
  if (report.career) lines.push(...careerMarkdown(report.career));
  if (report.words.length) {
    lines.push('', '## Nas suas palavras', '');
    for (const w of report.words) lines.push(`- ${w.question} — ${w.answer}`);
  }
  lines.push('', '> Este relatório não é diagnóstico psicológico nem previsão. Conteste o que não fizer sentido.', '');
  return lines.join('\n');
}
