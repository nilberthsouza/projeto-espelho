// Monta o relatório individual (objeto) e sua exportação em Markdown.
import { resolvePath } from './question-engine.js';
import { computeIndicators, detectThemes } from './scoring-engine.js';
import { resolutionStatus, RESOLUTIONS } from './decision-engine.js';
import { analyzeCareer } from './career-engine.js';
import { projectSalary, describeSalary } from './salary-engine.js';
import { analyzeRelationship, relationshipContradictions } from './relationship-engine.js';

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

export const RELATION_LABELS = {
  attention: 'Pede atenção',
  clear: 'Sem alerta nas respostas',
  insufficient: 'Dados insuficientes'
};

export const COUPLE_TITLE = 'Diferenças no relacionamento que vale conversar';
export const COUPLE_NOTE = 'São assuntos que casais costumam adiar. Nenhum deles, sozinho, é motivo para terminar.';

export const splitContradictions = (list) => ({
  couple: list.filter((c) => c.topic === 'relationship'),
  others: list.filter((c) => c.topic !== 'relationship')
});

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
  if (question.type === 'number') return `R$ ${value.toLocaleString('pt-BR')}`;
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
    confidence: theme.sources.length >= 5 ? 'probable' : 'hypothesis',
    feedback: state.feedback?.[theme.id] ?? null,
    evidence: theme.sources.map(declared)
  }));

  const contradictions = relationshipContradictions(bank.relationships, bank.rules, answers).map((rule) => {
    const resolution = state.resolutions?.[rule.id] ?? {};
    return {
      id: rule.id,
      topic: rule.topic ?? null,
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

  const relationshipStarted = bank.relationships && answered.some((q) => q.id.startsWith('re.'));
  const relationship = relationshipStarted ? analyzeRelationship(bank.relationships, answers) : null;
  for (const item of relationship?.findings ?? []) item.evidence = item.sources.map(declared);

  return {
    relationship,
    career,
    salary: bank.career?.salary ? describeSalary(bank.career.salary, projectSalary(bank.career.salary, answers)) : null,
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

function safetyMarkdown(safety) {
  return [
    `## ${safety.title}`, '', safety.message, '',
    ...(safety.isUrgent ? [`**${safety.urgent}**`, ''] : []),
    ...safety.channels.map((c) => `- **${c.number}** — ${c.label}`), '',
    ...safety.guidance.map((item) => `- ${item}`), '',
    safety.note, ''
  ];
}

function relationshipMarkdown(relationship) {
  if (!relationship.dimensions.length) return [];
  const lines = ['', '## Relacionamento', ''];
  for (const d of relationship.dimensions) lines.push(`- ${d.label}: ${RELATION_LABELS[d.status].toLowerCase()}`);
  if (relationship.broad) lines.push('', `**${relationship.broad.title}.** ${relationship.broad.text}`);
  for (const f of relationship.findings) {
    lines.push('', `### ${f.title} (${CONFIDENCE_LABELS[f.confidence]})`, '', f.why, '',
      `- O que experimentar: ${f.suggestion}`, `- Limite: ${f.limit}`);
  }
  lines.push('', '### Limites desta leitura', '', ...relationship.limitations.map((item) => `- ${item}`));
  return lines;
}

export function toMarkdown(report) {
  const lines = ['# Projeto Espelho — meu relatório', ''];
  lines.push(`Perguntas respondidas: ${report.answeredCount} de ${report.totalCount}.`, '');
  if (report.relationship?.safety.active) lines.push(...safetyMarkdown(report.relationship.safety));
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
  const { couple, others } = splitContradictions(report.contradictions);
  for (const [title, list, note] of [[COUPLE_TITLE, couple, COUPLE_NOTE], ['Possíveis contradições', others]]) {
    if (!list.length) continue;
    lines.push('', `## ${title}`, '', ...(note ? [note, ''] : []));
    for (const c of list) {
      lines.push(`- **${c.title}** — ${STATUS_LABELS[c.status]}. ${c.question}`);
      if (c.note) lines.push(`  - Sua anotação: ${c.note}`);
    }
  }
  if (report.career) lines.push(...careerMarkdown(report.career));
  if (report.salary) {
    const { title, lines: facts, verdict, note, sources } = report.salary;
    lines.push('', `## ${title}`, '', ...facts.map((fact) => `- ${fact}`), '', `**${verdict}**`, '', note, '',
      ...sources.map((source) => `- [${source.label}](${source.url})`));
  }
  if (report.relationship) lines.push(...relationshipMarkdown(report.relationship));
  if (report.words.length) {
    lines.push('', '## Nas suas palavras', '');
    for (const w of report.words) lines.push(`- ${w.question} — ${w.answer}`);
  }
  lines.push('', '> Este relatório não é diagnóstico psicológico nem previsão. Conteste o que não fizer sentido.', '');
  return lines.join('\n');
}

export const PROXIMITY_LABELS = {
  near: 'Próximos',
  some: 'Há diferenças',
  far: 'Bem diferentes',
  insufficient: 'Dados insuficientes'
};

const pairLine = (d) => `- ${d.label}. Você: ${d.mine}. Outra pessoa: ${d.theirs}.`;

export function comparisonMarkdown(result) {
  const lines = ['# Projeto Espelho — comparação', '',
    `Itens comparados: ${result.comparedCount} de ${result.totalCount}. Não existe nota geral.`];
  if (result.important.length) lines.push('', '## Conversem sobre isto primeiro', '', ...result.important.map(pairLine));
  for (const g of result.groups) {
    const score = g.score === null ? '' : ` (${g.score}/100 de proximidade)`;
    lines.push('', `## ${g.label}: ${PROXIMITY_LABELS[g.status]}${score}`);
    if (g.fewData) lines.push('', `Poucos dados: só ${g.compared} de ${g.total} itens.`);
    if (g.converge.length) lines.push('', '### Convergências', '', ...g.converge.map(pairLine));
    if (g.diverge.length) lines.push('', '### Divergências', '', ...g.diverge.map(pairLine));
  }
  if (result.questions.length) lines.push('', '## Perguntas para conversarem', '', ...result.questions.map((q) => `- ${q}`));
  lines.push('', '## Limites desta comparação', '', ...result.limitations.map((item) => `- ${item}`), '');
  return lines.join('\n');
}
