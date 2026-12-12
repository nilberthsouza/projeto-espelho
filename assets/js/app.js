// Interface e navegação. Toda regra de negócio está nos motores.
import { h, button, badge, download } from './dom.js';
import { compatibilityScreen, resetCompatibility } from './compatibility-view.js';
import { futuresScreen, resetFutures } from './future-view.js';
import { resolvePath, validateAnswer, validateQuestions, isAnswered, scaleRange, questionsFor, TEXT_LIMIT, NUMBER_LIMIT } from './question-engine.js';
import { projectSalary, describeSalary } from './salary-engine.js';
import { RESOLUTIONS } from './decision-engine.js';
import { assessSafety, relationshipContradictions } from './relationship-engine.js';
import { buildReport, toMarkdown, distanceText, CONFIDENCE_LABELS, STATUS_LABELS, RELATION_LABELS, splitContradictions, COUPLE_TITLE, COUPLE_NOTE } from './report-generator.js';
import { createStorage, emptyState } from './storage-manager.js';

const MODULES = ['identity', 'dreams', 'career', 'relationships'];
const main = document.getElementById('conteudo');

function localBackend() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const storage = createStorage(localBackend());
let state = storage.load();
let modules = [];
let rules = [];
let compatibility;
let futures;

const persist = () => storage.save(state);
const go = (route) => {
  if (location.hash === `#${route}`) render();
  else location.hash = route;
};

function bank() {
  const chosen = modules.filter((m) => state.modules.includes(m.id));
  return {
    questions: questionsFor(chosen.flatMap((m) => m.questions), state.level, state.answers),
    indicators: Object.assign({}, ...chosen.map((m) => m.indicators)),
    themes: Object.assign({}, ...chosen.map((m) => m.themes)),
    career: chosen.find((m) => m.career)?.career,
    relationships: chosen.find((m) => m.relationships)?.relationships,
    rules
  };
}

/** Compatibilidade e simulador olham todas as respostas, não só os módulos marcados. */
function fullBank() {
  return {
    questions: modules.flatMap((m) => m.questions),
    indicators: Object.assign({}, ...modules.map((m) => m.indicators)),
    themes: Object.assign({}, ...modules.map((m) => m.themes)),
    career: modules.find((m) => m.career).career,
    relationships: modules.find((m) => m.relationships).relationships,
    rules
  };
}

const contradictionsFor = (answers) => relationshipContradictions(bank().relationships, rules, answers);

function eraseAll() {
  if (!window.confirm('Apagar todas as respostas deste navegador? Não há como desfazer.')) return false;
  storage.clear();
  state = emptyState();
  resetCompatibility();
  resetFutures();
  return true;
}

/* ---------- Telas ---------- */

function safetyBlock(safety) {
  return h('section', { className: 'card safety', 'aria-labelledby': 'seguranca' },
    h('h2', { id: 'seguranca' }, safety.title),
    h('p', {}, safety.message),
    safety.isUrgent ? h('p', {}, h('strong', {}, safety.urgent)) : null,
    h('ul', {}, safety.channels.map((channel) => h('li', {},
      h('a', { href: `tel:${channel.number}` }, h('strong', {}, channel.number)), ` — ${channel.label}`))),
    h('ul', {}, safety.guidance.map((item) => h('li', {}, item))),
    h('p', {}, h('small', {}, safety.note)),
    h('div', { className: 'actions' }, button('Apagar tudo agora', () => { if (eraseAll()) go('inicio'); }, 'danger')));
}

function home() {
  const started = Object.keys(state.answers).length > 0;
  return [
    h('section', { className: 'hero' },
      h('div', { className: 'mirror', 'aria-hidden': 'true' }),
      h('h1', {}, 'O que você diz querer e o que você faz combinam?'),
      h('p', { className: 'lead' },
        'O Espelho é uma investigação sobre a sua própria vida. As perguntas mudam conforme as respostas, e ele aponta o que parece não fechar.'),
      h('div', { className: 'actions' },
        button(started ? 'Continuar de onde parei' : 'Começar', () => go(started && state.consent ? 'perguntas' : 'privacidade'), 'primary'),
        started ? button('Ver relatório', () => go('relatorio')) : null)),
    h('ul', { className: 'facts' },
      h('li', {}, h('strong', {}, 'Sem cadastro'), 'Nada de conta, e-mail ou senha.'),
      h('li', {}, h('strong', {}, 'Sem servidor'), 'As respostas são processadas só no seu navegador.'),
      h('li', {}, h('strong', {}, 'Sem veredito'), 'Toda conclusão mostra em que se baseou e pode ser contestada.'))
  ];
}

function privacy() {
  const save = h('input', { type: 'checkbox', checked: state.save });
  return [
    h('h1', {}, 'Antes de começar'),
    h('p', { className: 'notice' },
      'Suas respostas são processadas exclusivamente no seu navegador. O proprietário deste site não recebe, armazena ou consulta suas respostas pessoais. Não existe cadastro ou banco de dados centralizado.'),
    h('p', {}, 'A hospedagem (GitHub Pages) ainda pode registrar dados técnicos de acesso, como endereço IP e horário.'),
    h('label', { className: 'check' }, save,
      h('span', {}, 'Salvar meu progresso neste navegador. Em computador compartilhado, deixe desmarcado.')),
    h('div', { className: 'actions' },
      button('Entendi, continuar', () => {
        state.consent = true;
        state.save = save.checked;
        persist();
        go('modulos');
      }, 'primary'))
  ];
}

function moduleSelection() {
  const boxes = modules.map((m) => ({ module: m, input: h('input', { type: 'checkbox', checked: state.modules.includes(m.id) }) }));
  const error = h('p', { className: 'error', role: 'alert' });
  const levels = [
    ['short', 'Curta', 'O essencial. Novas perguntas só aparecem quando uma resposta pede.'],
    ['medium', 'Média', 'Mais detalhes sobre rotina, dinheiro, carreira e relação.'],
    ['full', 'Completa', 'Todas as perguntas.']
  ].map(([value, label, description]) => ({
    value, label, description, count: h('small'),
    input: h('input', { type: 'radio', name: 'versao', value, checked: state.level === value })
  }));
  // Mostra de quantas perguntas cada versão parte, conforme os módulos marcados.
  const recount = () => {
    const questions = boxes.filter((b) => b.input.checked).flatMap((b) => b.module.questions);
    for (const level of levels) {
      const { length } = resolvePath(questionsFor(questions, level.value, {}), {}).path;
      level.count.textContent = `Começa com ${length} perguntas e cresce conforme as respostas.`;
    }
  };
  for (const box of boxes) box.input.addEventListener('change', recount);
  recount();

  return [
    h('h1', {}, 'Por onde investigar?'),
    h('p', {}, 'Responda com o que é verdade hoje, não com o que gostaria que fosse. Você pode voltar e mudar.'),
    h('div', { className: 'cards' }, boxes.map(({ module, input }) =>
      h('label', { className: 'card choice' }, input,
        h('span', {}, h('strong', {}, module.title), h('small', {}, module.description))))),
    h('fieldset', {},
      h('legend', {}, h('h2', {}, 'Qual versão?')),
      h('div', { className: 'cards' }, levels.map((level) => h('label', { className: 'card choice' }, level.input,
        h('span', {}, h('strong', {}, level.label), h('small', {}, level.description), level.count))))),
    error,
    h('div', { className: 'actions' },
      button('Iniciar investigação', () => {
        const chosen = boxes.filter((b) => b.input.checked).map((b) => b.module.id);
        if (!chosen.length) {
          error.textContent = 'Escolha pelo menos um módulo.';
          return;
        }
        state.modules = chosen;
        state.level = levels.find((level) => level.input.checked)?.value ?? 'short';
        // Quem volta para aprofundar continua na primeira pergunta ainda sem resposta.
        const next = resolvePath(bank().questions, state.answers).path.findIndex((q) => !isAnswered(state.answers[q.id]));
        state.index = Math.max(0, next);
        persist();
        go('perguntas');
      }, 'primary'))
  ];
}

function answerField(question, current, set) {
  const option = (type, value, label, checked, onchange) =>
    h('label', { className: 'option' },
      h('input', { type, name: question.id, value: String(value), checked, onchange }),
      h('span', {}, label));

  switch (question.type) {
    case 'single':
    case 'comparison':
      return h('div', { className: question.type === 'comparison' ? 'options scenarios' : 'options' },
        question.options.map((o) => option('radio', o.value, o.label, current === o.value, () => set(o.value))));

    case 'multiple': {
      const selected = new Set(current ?? []);
      return h('div', { className: 'options' }, question.options.map((o) =>
        option('checkbox', o.value, o.label, selected.has(o.value), (event) => {
          if (!event.target.checked) selected.delete(o.value);
          else if (question.max && selected.size >= question.max) event.target.checked = false;
          else selected.add(o.value);
          set([...selected]);
        })));
    }

    case 'scale':
    case 'agreement': {
      const { min, max } = scaleRange(question);
      const numbers = Array.from({ length: max - min + 1 }, (_, i) => min + i);
      const [low, high] = question.type === 'agreement'
        ? ['Discordo totalmente', 'Concordo totalmente']
        : [question.scale.minLabel, question.scale.maxLabel];
      return h('div', {},
        h('div', { className: 'scale' },
          numbers.map((n) => {
            const item = option('radio', n, String(n), current === n, () => set(n));
            const end = n === min ? low : n === max ? high : null;
            if (end) item.firstChild.setAttribute('aria-label', `${n}, ${end}`);
            return item;
          })),
        h('div', { className: 'scale-labels', 'aria-hidden': 'true' }, h('span', {}, low), h('span', {}, high)));
    }

    case 'ranking': {
      const order = current ? [...current] : question.options.map((o) => o.value);
      const labels = new Map(question.options.map((o) => [o.value, o.label]));
      set(order);
      const list = h('ol', { className: 'ranking' });
      const status = h('p', { className: 'sr-only', role: 'status' });
      const draw = (focus) => {
        list.replaceChildren(...order.map((value, i) => {
          const move = (delta, symbol, name) => h('button', {
            type: 'button', className: 'btn small', disabled: i + delta < 0 || i + delta >= order.length,
            'aria-label': `${name} ${labels.get(value)}`, 'data-key': `${value}${delta}`,
            onclick: () => {
              [order[i], order[i + delta]] = [order[i + delta], order[i]];
              set([...order]);
              draw(`${value}${delta}`);
              status.textContent = `${labels.get(value)} agora na posição ${order.indexOf(value) + 1} de ${order.length}.`;
            }
          }, symbol);
          return h('li', {}, h('span', {}, labels.get(value)), move(-1, '↑', 'Subir'), move(1, '↓', 'Descer'));
        }));
        if (focus) {
          const target = list.querySelector(`[data-key="${focus}"]`);
          (target?.disabled ? target.parentElement.querySelector('button:not(:disabled)') : target)?.focus();
        }
      };
      draw();
      return h('div', {}, list, status);
    }

    case 'number':
      return h('input', {
        type: 'number', className: 'number', min: 1, max: NUMBER_LIMIT, step: 'any', inputMode: 'decimal',
        value: current ?? '', 'aria-label': question.text,
        oninput: (event) => set(event.target.value === '' ? undefined : Number(event.target.value))
      });

    default:
      return h('textarea', {
        rows: 4, maxLength: TEXT_LIMIT, value: current ?? '', 'aria-label': question.text,
        placeholder: 'Opcional. Fica só com você.', oninput: (event) => set(event.target.value)
      });
  }
}

function quiz() {
  const { questions } = bank();
  const { path } = resolvePath(questions, state.answers);
  state.index = Math.min(Math.max(0, state.index), path.length - 1);
  const question = path[state.index];
  const error = h('p', { className: 'error', role: 'alert' });
  const percent = Math.round((state.index / path.length) * 100);
  const bar = h('span');
  bar.style.width = `${percent}%`;

  const config = bank().relationships;
  const safety = config ? assessSafety(config, resolvePath(questions, state.answers).answers) : null;

  const set = (value) => {
    if (value === undefined) delete state.answers[question.id];
    else state.answers[question.id] = value;
    error.textContent = '';
    persist();
  };

  const forward = (event) => {
    event.preventDefault();
    if (!validateAnswer(question, state.answers[question.id])) {
      error.textContent = question.type === 'number' ? 'Digite um valor maior que zero, ou apague para pular.' : 'Escolha uma resposta para continuar.';
      return;
    }
    // O caminho é recalculado porque a resposta pode ter aberto um ramo ou um aprofundamento.
    const updated = resolvePath(bank().questions, state.answers).path;
    const next = updated.findIndex((q) => q.id === question.id) + 1;
    if (next < updated.length) {
      state.index = next;
      persist();
      render();
      return;
    }
    persist();
    const { answers } = resolvePath(bank().questions, state.answers);
    go(contradictionsFor(answers).length || salaryCard(answers) ? 'contradicoes' : 'relatorio');
  };

  return [
    h('div', { className: 'progress', role: 'progressbar', 'aria-label': 'Progresso', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': percent }, bar),
    h('p', { className: 'step' }, `Pergunta ${state.index + 1} · o caminho pode crescer ou encurtar`),
    h('form', { className: 'question', onsubmit: forward, noValidate: true },
      h('fieldset', {},
        h('legend', {}, h('h1', {}, question.text)),
        answerField(question, state.answers[question.id], set)),
      error,
      h('div', { className: 'actions' },
        button('Voltar', () => {
          if (state.index === 0) return go('modulos');
          state.index -= 1;
          persist();
          render();
        }),
        h('button', { type: 'submit', className: 'btn primary' }, isAnswered(state.answers[question.id]) || question.required ? 'Continuar' : 'Continuar (pode pular)'))),
    safety?.active && question.id.startsWith('re.') ? safetyBlock(safety) : null
  ];
}

function contradictions() {
  const { answers } = resolvePath(bank().questions, state.answers);
  const found = contradictionsFor(answers);
  const salary = salaryCard(answers);
  if (!found.length && !salary) {
    return [h('h1', {}, 'Nada a investigar por agora'), h('div', { className: 'actions' }, button('Ver relatório', () => go('relatorio'), 'primary'))];
  }
  const { couple, others } = splitContradictions(found);
  const card = (rule) => {
      const resolution = (state.resolutions[rule.id] ??= {});
      return h('fieldset', { className: 'card' },
        h('legend', {}, rule.title),
        h('p', {}, rule.question),
        h('div', { className: 'options' }, RESOLUTIONS.map((r) =>
          h('label', { className: 'option' },
            h('input', { type: 'radio', name: rule.id, checked: resolution.choice === r.value, onchange: () => { resolution.choice = r.value; persist(); } }),
            h('span', {}, r.label)))),
        h('textarea', {
          rows: 2, maxLength: TEXT_LIMIT, value: resolution.note ?? '', 'aria-label': `Anotação sobre ${rule.title}`,
          placeholder: 'Quer registrar o porquê? (opcional)',
          oninput: (event) => { resolution.note = event.target.value; persist(); }
        }));
  };

  return [
    h('h1', {}, 'Algumas coisas parecem não fechar'),
    h('p', {}, 'Uma resposta não anula a outra, e você não precisa mudar de prioridade. A ideia é deixar o custo das escolhas visível.'),
    couple.length ? [h('h2', {}, COUPLE_TITLE), h('p', {}, COUPLE_NOTE), couple.map(card)] : null,
    others.length ? [couple.length ? h('h2', {}, 'Outras contradições') : null, others.map(card)] : null,
    salary,
    h('div', { className: 'actions' },
      button('Voltar às perguntas', () => go('perguntas')),
      button('Ver relatório', () => go('relatorio'), 'primary'))
  ];
}

const exportData = () => download('espelho-perfil.json', JSON.stringify(state, null, 2), 'application/json');

const evidenceList = (evidence) => h('details', {},
  h('summary', {}, 'Por que isso apareceu'),
  h('ul', {}, evidence.map((e) => h('li', {}, e.question, ' ', h('strong', {}, e.answer)))));

const DIMENSION_BADGES = {
  tension: ['Em tensão', 'warn'],
  clear: ['Sem conflito aparente', 'probable'],
  insufficient: ['Dados insuficientes', 'muted']
};

const listBlock = (title, items) => [h('h4', {}, title), h('ul', {}, items.map((item) => h('li', {}, item)))];

function salaryCard(answers) {
  const config = bank().career?.salary;
  const text = config && describeSalary(config, projectSalary(config, answers));
  if (!text) return null;
  return h('article', { className: 'card' },
    h('h3', {}, text.title),
    text.lines.map((line) => h('p', {}, line)),
    h('p', {}, h('strong', {}, text.verdict)),
    h('p', {}, h('small', {}, text.note)),
    h('ul', {}, text.sources.map((source) => h('li', {},
      h('small', {}, h('a', { href: source.url, target: '_blank', rel: 'noopener noreferrer' }, source.label))))));
}

function careerSection(career, salary) {
  return h('section', {},
    h('h2', {}, 'Carreira'),
    h('p', {}, distanceText(career.distance)),
    salary,
    h('h3', {}, 'O plano fecha?'),
    h('ul', { className: 'indicators' }, career.dimensions.map((d) => h('li', { className: 'indicator' },
      h('div', { className: 'indicator-head' }, h('span', {}, d.label), badge(...DIMENSION_BADGES[d.status])),
      d.tensions.length ? h('small', {}, d.tensions.join(' · ')) : null))),
    h('h3', {}, 'Caminhos possíveis'),
    career.paths.length
      ? career.paths.map((path) => h('article', { className: 'card' },
        h('h3', {}, path.label, ' ', badge(CONFIDENCE_LABELS[path.confidence], path.confidence)),
        h('p', {}, path.summary),
        h('p', {}, h('strong', {}, 'Cenário: '), path.scenario),
        h('details', {},
          h('summary', {}, 'Competências, barreiras, transição e riscos'),
          listBlock('Competências', path.skills),
          listBlock('Barreiras', path.barriers),
          h('h4', {}, 'Formação'), h('p', {}, path.training),
          h('h4', {}, 'Como fazer a transição'), h('p', {}, path.transition),
          listBlock('Riscos', path.risks)),
        evidenceList(path.evidence)))
      : h('p', {}, 'Dados insuficientes para sugerir caminhos. Responda mais perguntas de carreira.'),
    career.sectors.length ? [h('h3', {}, 'Competências por setor'), ...career.sectors.map((s) => h('article', { className: 'card' },
      h('h3', {}, s.label),
      h('ul', {}, s.skills.map((skill) => h('li', {}, skill))),
      h('p', {}, s.training)))] : null,
    career.barriers.length ? [h('h3', {}, 'O que você disse que te trava'),
      h('ul', {}, career.barriers.map((b) => h('li', {}, h('strong', {}, `${b.label}: `), b.advice)))] : null,
    h('h3', {}, 'Limites desta leitura'),
    h('ul', {}, career.limitations.map((item) => h('li', {}, item))));
}

const RELATION_BADGES = { attention: 'warn', clear: 'probable', insufficient: 'muted' };

function relationshipSection(relationship) {
  if (relationship.safety.active) {
    return [safetyBlock(relationship.safety),
      h('p', {}, 'As demais leituras sobre a relação foram deixadas de lado: a segurança vem antes delas.')];
  }
  if (!relationship.dimensions.length) return null;
  return h('section', {},
    h('h2', {}, 'Relacionamento'),
    h('ul', { className: 'indicators' }, relationship.dimensions.map((d) => h('li', { className: 'indicator' },
      h('div', { className: 'indicator-head' }, h('span', {}, d.label), badge(RELATION_LABELS[d.status], RELATION_BADGES[d.status]))))),
    relationship.broad ? h('article', { className: 'card' }, h('h3', {}, relationship.broad.title), h('p', {}, relationship.broad.text)) : null,
    relationship.findings.map((finding) => h('article', { className: 'card' },
      h('h3', {}, finding.title, ' ', badge(CONFIDENCE_LABELS[finding.confidence], finding.confidence)),
      h('p', {}, finding.why),
      h('p', {}, h('strong', {}, 'O que experimentar: '), finding.suggestion),
      h('p', {}, h('small', {}, `Limite: ${finding.limit}`)),
      evidenceList(finding.evidence))),
    h('h3', {}, 'Limites desta leitura'),
    h('ul', {}, relationship.limitations.map((item) => h('li', {}, item))));
}

function contradictionSections(list) {
  const { couple, others } = splitContradictions(list);
  const section = (title, items, note) => (items.length ? h('section', {},
    h('h2', {}, title),
    note ? h('p', {}, note) : null,
    items.map((c) => h('article', { className: 'card' },
      h('h3', {}, c.title, ' ', badge(STATUS_LABELS[c.status], c.status === 'explained' ? 'probable' : 'warn')),
      h('p', {}, c.question),
      c.note ? h('p', { className: 'quote' }, c.note) : null,
      evidenceList(c.evidence)))) : null);
  return [
    section(COUPLE_TITLE, couple, COUPLE_NOTE),
    section('Possíveis contradições', others),
    button('Revisar contradições', () => go('contradicoes'))
  ];
}

function report() {
  const data = buildReport(bank(), state);
  if (!data.answeredCount) {
    return [
      h('h1', {}, 'Ainda não há o que refletir'),
      h('p', {}, 'Responda algumas perguntas para gerar o relatório.'),
      h('div', { className: 'actions' }, button('Começar', () => go('privacidade'), 'primary'))
    ];
  }

  const indicator = (item) => {
    const fill = h('span');
    fill.style.width = `${item.score ?? 0}%`;
    return h('li', { className: 'indicator' },
      h('div', { className: 'indicator-head' },
        h('span', {}, item.label),
        item.score === null
          ? badge('Dados insuficientes', 'muted')
          : h('span', {}, badge(item.status === 'contradictory' ? 'Sinais contraditórios' : CONFIDENCE_LABELS[item.confidence], item.status === 'contradictory' ? 'warn' : item.confidence), ` ${item.score}/100`)),
      h('div', { className: 'meter', 'aria-hidden': 'true' }, fill));
  };

  const feedback = (hypothesis, value, label) => h('button', {
    type: 'button', className: 'btn small', 'aria-pressed': String(hypothesis.feedback === value),
    onclick: (event) => {
      state.feedback[hypothesis.id] = value;
      persist();
      for (const other of event.target.parentElement.children) other.setAttribute('aria-pressed', String(other === event.target));
    }
  }, label);

  const unsafe = data.relationship?.safety.active;

  return [
    h('h1', {}, 'Seu reflexo até aqui'),
    h('p', {}, `${data.answeredCount} de ${data.totalCount} perguntas respondidas. Os números descrevem suas respostas, não o seu valor.`),
    unsafe ? relationshipSection(data.relationship) : null,
    data.priorities.length ? h('section', {},
      h('h2', {}, 'Prioridades declaradas ', badge('Certo', 'certain')),
      h('ol', {}, data.priorities.map((p) => h('li', {}, p)))) : null,
    data.hypotheses.length ? h('section', {},
      h('h2', {}, 'Hipóteses para você testar'),
      data.hypotheses.map((hypothesis) => h('article', { className: 'card' },
        h('h3', {}, hypothesis.label, ' ', badge(CONFIDENCE_LABELS[hypothesis.confidence], hypothesis.confidence)),
        h('p', {}, hypothesis.text),
        h('div', { className: 'actions' }, feedback(hypothesis, 'yes', 'Faz sentido'), feedback(hypothesis, 'no', 'Não faz sentido')),
        evidenceList(hypothesis.evidence)))) : null,
    data.contradictions.length ? contradictionSections(data.contradictions) : null,
    data.career ? careerSection(data.career, salaryCard(resolvePath(bank().questions, state.answers).answers)) : null,
    data.relationship && !unsafe ? relationshipSection(data.relationship) : null,
    data.indicators.length ? h('section', {}, h('h2', {}, 'Indicadores'), h('ul', { className: 'indicators' }, data.indicators.map(indicator))) : null,
    data.words.length ? h('section', {},
      h('h2', {}, 'Nas suas palavras'),
      data.words.map((w) => h('article', { className: 'card' }, h('h3', {}, w.question), h('p', { className: 'quote' }, w.answer)))) : null,
    h('div', { className: 'actions' },
      button('Exportar relatório (.md)', () => download('espelho-relatorio.md', toMarkdown(data), 'text/markdown'), 'primary'),
      button('Exportar respostas (.json)', exportData),
      button('Simular futuros', () => go('futuros')),
      button('Compatibilidade', () => go('compatibilidade')),
      button('Rever respostas', () => { state.index = 0; go('perguntas'); }),
      button(state.level === 'full' ? 'Escolher módulos' : 'Aprofundar (versão maior)', () => go('modulos')))
  ];
}

function compatibilityRoute() {
  const config = modules.find((m) => m.relationships).relationships;
  const all = fullBank();
  const safety = assessSafety(config, resolvePath(all.questions, state.answers).answers);
  return compatibilityScreen(compatibility, all, state.answers, safety.active ? safetyBlock(safety) : null);
}

const futuresRoute = () => futuresScreen(futures, fullBank(), state.answers);

function settings() {
  const save = h('input', { type: 'checkbox', checked: state.save, onchange: () => { state.save = save.checked; persist(); } });
  const status = h('p', { role: 'status' });
  return [
    h('h1', {}, 'Meus dados'),
    h('p', {}, `${Object.keys(state.answers).length} respostas nesta sessão.`),
    h('label', { className: 'check' }, save, h('span', {}, 'Manter o progresso salvo neste navegador. Desmarcar apaga a cópia salva.')),
    h('div', { className: 'actions' },
      button('Exportar meu perfil', exportData),
      button('Apagar tudo', () => {
        if (!eraseAll()) return;
        status.textContent = 'Tudo apagado.';
      }, 'danger')),
    status
  ];
}

const ROUTES = {
  inicio: home,
  privacidade: privacy,
  modulos: moduleSelection,
  perguntas: quiz,
  contradicoes: contradictions,
  relatorio: report,
  compatibilidade: compatibilityRoute,
  futuros: futuresRoute,
  dados: settings
};

function render(moveFocus = true) {
  let route = location.hash.slice(1) || 'inicio';
  if (!ROUTES[route]) route = 'inicio';
  if (['modulos', 'perguntas', 'contradicoes'].includes(route) && !state.consent) route = 'privacidade';
  const scroll = window.scrollY;
  main.replaceChildren(...[ROUTES[route]()].flat(Infinity).filter(Boolean));
  const heading = main.querySelector('h1');
  document.title = route === 'inicio' || !heading ? 'Projeto Espelho' : `${heading.textContent} — Projeto Espelho`;
  for (const link of document.querySelectorAll('.top nav a')) {
    if (link.hash === `#${route}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (moveFocus) {
    // O leitor de tela começa pelo título da nova tela (na investigação, a pergunta).
    if (heading) heading.tabIndex = -1;
    (heading ?? main).focus({ preventScroll: true });
    window.scrollTo(0, 0);
  } else {
    window.scrollTo(0, scroll);
  }
}

async function loadJson(name) {
  const response = await fetch(`assets/data/${name}.json`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response.json();
}

async function start() {
  try {
    const [decisions, shared, scenarios, ...loaded] = await Promise.all(['decisions', 'compatibility', 'futures', ...MODULES].map(loadJson));
    rules = decisions.rules;
    compatibility = shared;
    futures = scenarios;
    modules = loaded;
    const errors = validateQuestions(modules.flatMap((m) => m.questions));
    if (errors.length) throw new Error(errors.join('; '));
  } catch (error) {
    console.error(error);
    main.replaceChildren(h('p', { className: 'error' }, 'Não foi possível carregar as perguntas. Se abriu o arquivo direto do disco, use um servidor local (npm start).'));
    return;
  }
  document.querySelector('[data-skip]').addEventListener('click', (event) => {
    event.preventDefault();
    main.focus();
  });
  window.addEventListener('hashchange', () => render());
  render(false);
}

start();
