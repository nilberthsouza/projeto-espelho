// Telas de código compartilhável e comparação. O código nunca vai para a URL nem é salvo.
import { h, button, badge, download } from './dom.js';
import { fullProfile, selectGroups, encodeProfile, decodeProfile, CodeError, MAX_CODE_LENGTH } from './profile-encoder.js';
import { compareProfiles, describeValue } from './compatibility-engine.js';
import { comparisonMarkdown, PROXIMITY_LABELS } from './report-generator.js';

const PROXIMITY_BADGES = { near: 'probable', some: 'warn', far: 'warn', insufficient: 'muted' };

// Só em memória: o código de outra pessoa não é dado nosso para guardar.
const blank = () => ({ groups: new Set(), code: '', input: '', result: null });
let session = blank();

export const resetCompatibility = () => {
  session = blank();
};

const failureText = (error) => (error instanceof CodeError
  ? error.message
  : 'Este navegador não conseguiu processar o código. Abra o site por HTTPS em um navegador atualizado.');

function shareSection(config, bank, profile) {
  const output = h('textarea', { rows: 5, readOnly: true, value: session.code, 'aria-label': 'Seu código', className: 'code' });
  const status = h('p', { role: 'status' });
  const error = h('p', { className: 'error', role: 'alert' });
  const result = h('div', { hidden: !session.code }, output,
    h('div', { className: 'actions' }, button('Copiar código', async () => {
      try {
        await navigator.clipboard.writeText(output.value);
        status.textContent = 'Copiado.';
      } catch {
        output.select();
        status.textContent = 'Selecione o texto e copie.';
      }
    })), status);

  // Mudar a escolha invalida o código já gerado.
  const invalidate = () => {
    session.code = '';
    output.value = '';
    result.hidden = true;
  };

  const group = (g) => {
    const items = g.items.filter((item) => profile[item.id] !== undefined);
    return h('div', { className: 'card' },
      h('label', { className: 'check' },
        h('input', {
          type: 'checkbox', disabled: !items.length, checked: session.groups.has(g.id),
          onchange: (event) => {
            if (event.target.checked) session.groups.add(g.id);
            else session.groups.delete(g.id);
            invalidate();
          }
        }),
        h('span', {}, h('strong', {}, g.label), ' — ', g.description)),
      items.length
        ? h('details', {}, h('summary', {}, 'Ver o que vai no código'),
          h('ul', {}, items.map((item) => h('li', {}, `${item.label}: `, h('strong', {}, describeValue(item, profile[item.id], bank))))))
        : h('small', {}, 'Você ainda não respondeu nada deste grupo.'));
  };

  return h('section', {},
    h('h2', {}, 'Meu código'),
    h('p', { className: 'notice' },
      'Quem tiver o código consegue ler o conteúdo: ele não é criptografado. Envie só a quem você quer que saiba, e marque apenas o que aceita mostrar. Nomes, textos que você escreveu e respostas sobre a relação atual nunca entram.'),
    config.groups.map(group),
    error,
    h('div', { className: 'actions' }, button('Gerar código', async () => {
      error.textContent = '';
      const chosen = selectGroups(config, profile, [...session.groups]);
      if (!Object.keys(chosen).length) {
        error.textContent = 'Marque pelo menos um grupo com respostas.';
        return;
      }
      try {
        session.code = await encodeProfile(chosen);
        output.value = session.code;
        result.hidden = false;
      } catch (failure) {
        error.textContent = failureText(failure);
      }
    }, 'primary')),
    result);
}

const pairs = (title, list) => (list.length
  ? [h('h4', {}, title), h('ul', {}, list.map((d) => h('li', {}, h('strong', {}, `${d.label}. `), `Você: ${d.mine}. Outra pessoa: ${d.theirs}.`)))]
  : null);

function comparisonResult(result) {
  const meter = (score) => {
    const fill = h('span');
    fill.style.width = `${score ?? 0}%`;
    return h('div', { className: 'meter', 'aria-hidden': 'true' }, fill);
  };
  return [
    h('h2', {}, 'Comparação'),
    h('p', {}, `${result.comparedCount} de ${result.totalCount} itens puderam ser comparados. Cada dimensão é lida separadamente; não existe nota geral.`),
    result.important.length ? h('article', { className: 'card important' },
      h('h3', {}, 'Conversem sobre isto primeiro'),
      h('p', {}, 'Diferenças neste nível costumam pesar em decisões difíceis de desfazer.'),
      h('ul', {}, result.important.map((d) => h('li', {}, h('strong', {}, `${d.label}. `), `Você: ${d.mine}. Outra pessoa: ${d.theirs}.`)))) : null,
    result.groups.map((g) => h('article', { className: 'card' },
      h('div', { className: 'indicator-head' },
        h('h3', {}, g.label),
        h('span', {}, badge(PROXIMITY_LABELS[g.status], PROXIMITY_BADGES[g.status]), g.score === null ? '' : ` ${g.score}/100 de proximidade`)),
      meter(g.score),
      g.fewData ? h('p', {}, h('small', {}, `Poucos dados: só ${g.compared} de ${g.total} itens.`)) : null,
      pairs('Convergências', g.converge),
      pairs('Divergências', g.diverge))),
    result.questions.length ? [h('h3', {}, 'Perguntas para conversarem'),
      h('ul', {}, result.questions.map((q) => h('li', {}, q)))] : null,
    h('h3', {}, 'Limites desta comparação'),
    h('ul', {}, result.limitations.map((item) => h('li', {}, item))),
    h('div', { className: 'actions' },
      button('Exportar comparação (.md)', () => download('espelho-comparacao.md', comparisonMarkdown(result), 'text/markdown')))
  ];
}

function compareSection(config, bank, profile) {
  const input = h('textarea', {
    rows: 5, value: session.input, maxLength: MAX_CODE_LENGTH * 2, className: 'code', spellcheck: false,
    'aria-label': 'Código da outra pessoa', placeholder: 'Cole aqui o código que você recebeu',
    oninput: (event) => { session.input = event.target.value; }
  });
  const error = h('p', { className: 'error', role: 'alert' });
  const output = h('div', {});
  const draw = () => output.replaceChildren(...(session.result ? comparisonResult(session.result).flat().filter(Boolean) : []));
  draw();

  return h('section', {},
    h('h2', {}, 'Comparar com outra pessoa'),
    h('p', {}, 'A comparação é feita aqui no navegador, entre o código colado e as suas respostas.'),
    input,
    error,
    h('div', { className: 'actions' }, button('Comparar', async () => {
      error.textContent = '';
      session.result = null;
      try {
        const theirs = await decodeProfile(config, bank, session.input);
        session.result = compareProfiles(config, bank, profile, theirs);
        if (!session.result.comparedCount) {
          session.result = null;
          error.textContent = 'Não há nada em comum para comparar. Responda às perguntas dos mesmos assuntos que vieram no código.';
        }
      } catch (failure) {
        error.textContent = failureText(failure);
      }
      draw();
    }, 'primary')),
    output);
}

/** Com o protocolo de segurança ativo, não há comparação nem roteiro de conversa. */
export function compatibilityScreen(config, bank, answers, safety) {
  const profile = fullProfile(config, bank, answers);
  const hasData = Object.keys(profile).length > 0;
  return [
    h('h1', {}, 'Compatibilidade'),
    safety,
    hasData ? shareSection(config, bank, profile)
      : h('p', {}, 'Responda algumas perguntas antes de gerar um código ou comparar.'),
    hasData && !safety ? compareSection(config, bank, profile) : null,
    safety ? h('p', {}, 'A comparação e as perguntas para o casal ficam desativadas enquanto houver esses sinais: a segurança vem antes.') : null
  ];
}
