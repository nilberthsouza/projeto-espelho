// Quanto o salário precisaria crescer para chegar à meta, em poder de compra de hoje.

const compound = (rate, years) => (1 + rate) ** years;

export function projectSalary(config, answers) {
  const current = answers['ca.salary'];
  const goal = answers['ca.salary_goal'];
  const years = answers['ca.deadline'];
  if (!(current > 0) || !(goal > current) || !(years > 0)) return null;

  const { stayRate, switchRate, yearsPerSwitch } = config;
  const switches = Math.max(1, Math.floor(years / yearsPerSwitch));
  // Em um ano com troca vale o ganho da troca; nos demais, o reajuste de quem fica.
  const after = (changes) => current * compound(switchRate, changes) * compound(stayRate, years - changes);

  const staying = after(0);
  const switching = after(switches);
  let switchesNeeded = 0;
  while (after(switchesNeeded) < goal && switchesNeeded < years) switchesNeeded += 1;

  let verdict = 'unrealistic';
  if (staying >= goal) verdict = 'staying';
  else if (switching >= goal) verdict = 'switching';
  else if (after(switchesNeeded) >= goal) verdict = 'stretch';

  return {
    current, goal, years, switches, staying, switching, verdict,
    switchesNeeded: verdict === 'unrealistic' ? null : switchesNeeded,
    requiredRate: (goal / current) ** (1 / years) - 1
  };
}

const money = (value) => `R$ ${Math.round(value).toLocaleString('pt-BR')}`;
const percent = (rate) => `${(rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Frases prontas, usadas na tela e no relatório exportado. */
export function describeSalary(config, projection) {
  if (!projection) return null;
  const { current, goal, years, requiredRate, staying, switching, switches, switchesNeeded, verdict } = projection;
  const span = plural(years, 'ano', 'anos');
  const verdicts = {
    staying: 'A meta é realista mesmo sem trocar de empresa, se o reajuste médio se mantiver.',
    switching: `Ficando na mesma empresa, dificilmente chega lá. Com ${plural(switches, 'troca', 'trocas')} de emprego no período, a meta é realista.`,
    stretch: `A meta é apertada: exigiria ${plural(switchesNeeded ?? 0, 'troca', 'trocas')} de emprego em ${span}, todas com ganho na média. Promoção, novo ofício ou outra fonte de renda provavelmente precisam entrar no plano.`,
    unrealistic: `Nem trocando de emprego todo ano a média alcança a meta. Para chegar lá é preciso um salto: outra profissão, um cargo bem acima, negócio próprio, ou então rever o valor ou o prazo.`
  };
  return {
    title: 'Sua meta de salário fecha?',
    lines: [
      `De ${money(current)} para ${money(goal)} em ${span}, seu salário precisaria crescer ${percent(requiredRate)} ao ano acima da inflação.`,
      `Ficando na mesma empresa (cerca de ${percent(config.stayRate)} ao ano): perto de ${money(staying)}.`,
      `Trocando de emprego ${plural(switches, 'vez', 'vezes')} (cerca de ${percent(config.switchRate)} por troca): perto de ${money(switching)}.`
    ],
    verdict: verdicts[verdict],
    note: config.note,
    sources: config.sources
  };
}
