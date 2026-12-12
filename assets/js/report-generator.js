// Monta o relatório individual (objeto) e sua exportação em Markdown.
import { resolvePath } from './question-engine.js';
import { computeIndicators, detectThemes } from './scoring-engine.js';
import { findContradictions, resolutionStatus, RESOLUTIONS } from './decision-engine.js';

export const CONFIDENCE_LABELS = { certain: 'Certo', probable: 'Provável', hypothesis: 'Hipótese' };
export const STATUS_LABELS = {
  explained: 'Explicada por você',
  revising: 'Prioridade em revisão',
  open: 'Em aberto',
  pending: 'Ainda não investigada'
};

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

  return {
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

export function toMarkdown(report) {
  const lines = ['# Projeto Espelho — meu relatório', ''];
  lines.push(`Perguntas respondidas: ${report.answeredCount} de ${report.totalCount}.`, '');
  if (report.priorities.length) {
    lines.push('## Prioridades declaradas (Certo)', '');
    report.priorities.forEach((p, i) => lines.push(`${i + 1}. ${p}`));
    lines.push('');
  }
  lines.push('## Indicadores', '');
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
  if (report.words.length) {
    lines.push('', '## Nas suas palavras', '');
    for (const w of report.words) lines.push(`- ${w.question} — ${w.answer}`);
  }
  lines.push('', '> Este relatório não é diagnóstico psicológico nem previsão. Conteste o que não fizer sentido.', '');
  return lines.join('\n');
}
