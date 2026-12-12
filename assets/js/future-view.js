// Tela "E se…": nada aqui é salvo.
import { h } from './dom.js';
import { availableScenarios, simulate } from './future-engine.js';

const chosen = new Set();

export const resetFutures = () => chosen.clear();

const list = (title, items) => (items.length
  ? [h('h3', {}, title), h('ul', {}, items.map((item) => h('li', {}, item)))]
  : []);

function outcome(result) {
  if (!result.scenarios.length) return [h('p', {}, 'Marque um ou mais cenários para ver o que mudaria.')];
  const changed = result.resolved.length + result.created.length + result.opened.length + result.closed.length;
  return [
    h('h2', {}, 'Se isso acontecesse'),
    result.scenarios.map((s) => h('article', { className: 'card' },
      h('h3', {}, s.label),
      h('p', {}, h('strong', {}, 'Poderia trazer: '), s.gain),
      h('p', {}, h('strong', {}, 'Poderia custar: '), s.cost),
      h('p', {}, h('strong', {}, 'Precisaria ser verdade: '), s.needs))),
    changed ? null : h('p', {}, 'Nas regras do Espelho, nada muda com essa combinação.'),
    list('Tensões que deixariam de aparecer', result.resolved),
    list('Tensões que passariam a aparecer', result.created),
    list('Tensões que continuariam', result.remaining),
    list('Caminhos de carreira que se abririam', result.opened),
    list('Caminhos de carreira que sairiam da lista', result.closed)
  ].flat(2).filter(Boolean);
}

export function futuresScreen(config, bank, answers) {
  const scenarios = availableScenarios(config, bank, answers);
  // Cenários que deixaram de se aplicar não continuam marcados.
  for (const id of chosen) if (!scenarios.some((s) => s.id === id)) chosen.delete(id);

  const output = h('div', {});
  const status = h('p', { className: 'sr-only', role: 'status' });
  const draw = () => output.replaceChildren(...outcome(simulate(config, bank, answers, [...chosen])));
  draw();

  return [
    h('h1', {}, 'E se…'),
    h('p', {}, 'Experimente uma mudança hipotética e veja o que ela altera na leitura das suas respostas. São condições, não previsões.'),
    scenarios.length
      ? [h('fieldset', {},
        h('legend', { className: 'sr-only' }, 'Cenários para simular'),
        h('div', { className: 'options' }, scenarios.map((s) => h('label', { className: 'option' },
          h('input', {
            type: 'checkbox', checked: chosen.has(s.id),
            onchange: (event) => {
              if (event.target.checked) chosen.add(s.id);
              else chosen.delete(s.id);
              draw();
              status.textContent = 'Resultado da simulação atualizado.';
            }
          }),
          h('span', {}, s.label))))),
      status, output,
      h('h2', {}, 'Limites da simulação'),
      h('ul', {}, config.limitations.map((item) => h('li', {}, item)))]
      : h('p', {}, 'Ainda não há cenários para as suas respostas. O módulo de Carreira é o que mais alimenta esta tela.')
  ];
}
