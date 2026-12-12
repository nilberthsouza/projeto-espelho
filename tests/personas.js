// Personas fictícias, cada uma com uma vida diferente, para percorrer o questionário inteiro.

const identity = (answers) => ({
  'id.health': 4, 'id.exercise': 'regular', 'id.exercise_cost': 'no', 'id.direction': 'yes', 'id.keep': ['security'], 'id.future': 'same', 'id.scenario': 'steady',
  'id.problem': ['time'], 'id.change': 'routine',
  'id.values': ['family', 'health', 'stability', 'freedom', 'achievement'],
  'id.stability': 3, 'id.venture': 'no', 'id.runway': 'some', 'id.hours': '30to45', 'id.reduce': 'wish',
  'id.autonomy': 3, 'id.rules': 3, 'id.ambition': 5, 'id.discipline': 'irregular', 'id.organize': 3,
  'id.curiosity': 'need', 'id.social': 'few', 'id.recognition': 3, 'id.family': 3,
  'id.money': 'save', 'id.debt': 'some', 'id.money_meaning': 3, 'id.work_worth': 'done',
  'id.work_drain': 'chaos', 'id.stuck': 'year', 'id.decade': 'solid', 'id.future_clear': 3,
  'id.future_blur': 'urgent', 'id.check_stability': 2, 'id.check_autonomy': 2,
  ...answers
});

const dreams = (answers) => ({
  'dr.search': ['people'], 'dr.envy': 'remote', 'dr.money': 'care', 'dr.after': 'Ensinar.',
  'dr.flow': 'talk', 'dr.childhood': 'Na escola, desenhando.', 'dr.abandoned': 'no', 'dr.which': 'Um curso.',
  'dr.why': 'time', 'dr.judged': 'cause', 'dr.remember': 'helped', 'dr.admire': 'served',
  'dr.admire_what': 'Escuta sem pressa.', 'dr.hobby': ['care'], 'dr.hobby_gap': 'time',
  'dr.experience': ['volunteer'], 'dr.step': 'small', 'dr.step_why': 'Pesquisar um curso.', 'dr.missing': '',
  ...answers
});

const together = (answers) => ({
  're.status': 'dating', 're.fear': 'never', 're.control': ['none'], 're.violence': ['none'],
  're.duration': 1, 're.distance': 'no', 're.initiative': 4, 're.effort': 2, 're.concessions': 'both',
  're.trust': 4, 're.check': 'never', 're.respect': 4, 're.communication': 4, 're.repair': 'talk',
  're.support': 4, 're.together': 'yes', 're.children': 'unsure', 're.children_partner': 'unsure',
  're.marriage': 'yes', 're.marriage_partner': 'yes', 're.finances': 'talking', 're.location': 'aligned',
  're.abroad': 'no', 're.partner_abroad': 'would', 're.partner_education': 'degree', 're.partner_language': 'learning',
  're.partner_move': 'yes', 're.partner_plans': 'supports', 're.faith': 'aligned', 're.parents': 'agreed', 're.chores': 'shared',
  're.satisfaction': 4, 're.betrayal': 1, 're.shared': ['plans'], 're.seeing': 'weekly',
  're.reunion': 'date', 're.mover': 'agreed', 're.visits': 'often', 're.contact': 4, 're.good': '',
  ...answers
});

const money = (answers) => ({
  'ca.satisfaction': 'ok', 'ca.housing': 'alone', 'ca.alone': 'tight', 'ca.vehicle': 'no', 'ca.license': 'yes',
  'ca.installments': ['none'], 'ca.pension': 'yes', 'ca.savings': 'reserve', 'ca.trade': 'yes',
  'ca.family_relation': 'good', 'ca.leave_home': 'intention', 'ca.screen': 1, 'ca.screen_excess': 'no', 'ca.need': ['study'], 'ca.avoid': ['none'], 'ca.salary': 3000, 'ca.salary_goal': 6000, 'ca.home_env': ['fine'], 'ca.spending': ['save'],
  ...answers
});

const single = (answers) => ({ 're.status': 'none', 're.abroad': 'no', 're.children': 'unsure', 're.marriage': 'unsure', ...answers });

export const personas = [
  {
    name: 'Ana, 20, estuda e nunca trabalhou',
    answers: {
      ...money({ 'ca.housing': 'family', 'ca.alone': 'no' }),
      ...identity({ 'id.direction': 'unsure', 'id.scenario': 'open', 'id.money': 'grow', 'id.future_clear': 2, 'id.future_blur': 'options' }),
      ...dreams({ 'dr.envy': 'published', 'dr.hobby': ['make', 'learn'] }),
      'ca.situation': 'studying', 'ca.education': 4, 'ca.course_area': 'arts', 'ca.course': 'Design',
      'ca.profession': 'Estudante', 'ca.field': 'none', 'ca.income': 0, 'ca.location': 'city',
      'ca.mobility': 'yes', 'ca.income_goal': 2, 'ca.income_min': 1, 'ca.deadline': 3,
      'ca.sectors': ['arts'], 'ca.mode': 'hybrid', 'ca.nature': ['create'], 'ca.interests': ['art'],
      'ca.study': 3, 'ca.risk': 'medium', 'ca.barriers': ['contacts', 'confidence'],
      ...single({ 're.marriage': 'unsure' })
    }
  },
  {
    name: 'Bruno, 38, tecnologia, casado, quer estabilidade',
    answers: {
      ...money({ 'ca.housing': 'partner', 'ca.vehicle': 'paid', 'ca.savings': 'invest' }),
      ...identity({ 'id.stability': 5, 'id.family': 5, 'id.discipline': 'done', 'id.organize': 5 }),
      ...dreams({ 'dr.search': ['tech'], 'dr.money': 'project', 'dr.flow': 'solve' }),
      'ca.situation': 'working', 'ca.education': 5, 'ca.course_area': 'tech', 'ca.course': 'Sistemas',
      'ca.profession': 'Desenvolvedor', 'ca.field': 'tech', 'ca.experience': 7, 'ca.bond': 'clt',
      'ca.income': 4, 'ca.location': 'metro', 'ca.mobility': 'no', 'ca.income_goal': 4, 'ca.income_min': 3,
      'ca.deadline': 5, 'ca.move': 'stay', 'ca.mode': 'remote', 'ca.nature': ['analyze'],
      'ca.interests': ['gadgets'], 'ca.study': 1, 'ca.risk': 'low', 'ca.barriers': ['time'],
      ...together({ 're.status': 'married', 're.duration': 3, 're.children': 'no', 're.children_partner': 'no' })
    }
  },
  {
    name: 'Carla, 29, namoro à distância e mudança de área',
    answers: {
      ...money({}),
      ...identity({ 'id.direction': 'no', 'id.change': 'job', 'id.venture': 'maybe', 'id.work_drain': 'stuck' }),
      ...dreams({}),
      'ca.situation': 'working', 'ca.education': 5, 'ca.course_area': 'business', 'ca.course': 'Administração',
      'ca.profession': 'Analista', 'ca.field': 'business', 'ca.experience': 3, 'ca.bond': 'clt',
      'ca.income': 2, 'ca.location': 'metro', 'ca.mobility': 'no', 'ca.income_goal': 3, 'ca.income_min': 2,
      'ca.deadline': 3, 'ca.move': 'change', 'ca.sectors': ['health'], 'ca.mode': 'remote',
      'ca.nature': ['care'], 'ca.interests': ['people'], 'ca.study': 2, 'ca.risk': 'medium',
      'ca.barriers': ['money', 'knowledge'],
      ...together({ 're.distance': 'yes', 're.reunion': 'none', 're.mover': 'never', 're.location': 'never', 're.visits': 'some' })
    }
  },
  {
    name: 'Diego, 45, dono de negócio, sem tempo',
    answers: {
      ...money({}),
      ...identity({ 'id.venture': 'yes', 'id.runway': 'none', 'id.hours': 'gt60', 'id.reduce': 'no', 'id.ambition': 9, 'id.discipline': 'dropped', 'id.money': 'debt', 'id.debt': 'often' }),
      ...dreams({ 'dr.money': 'rest', 'dr.flow': 'none', 'dr.abandoned': 'yes', 'dr.hobby': ['none'], 'dr.step': 'no' }),
      'ca.situation': 'working', 'ca.education': 2, 'ca.profession': 'Comerciante', 'ca.field': 'business',
      'ca.experience': 7, 'ca.bond': 'business', 'ca.income': 2, 'ca.location': 'town', 'ca.mobility': 'no',
      'ca.income_goal': 4, 'ca.income_min': 3, 'ca.deadline': 1, 'ca.move': 'unsure', 'ca.mode': 'onsite',
      'ca.nature': ['sell', 'lead'], 'ca.interests': ['money'], 'ca.study': 0, 'ca.risk': 'high',
      'ca.barriers': ['money', 'time', 'unclear'],
      ...together({ 're.status': 'living', 're.children': 'yes', 're.children_partner': 'yes', 're.communication': 2, 're.repair': 'repeat', 're.effort': 4, 're.initiative': 2 })
    }
  },
  {
    name: 'Elisa, 31, relação com controle e ameaça',
    answers: {
      ...money({}),
      ...identity({}),
      ...dreams({}),
      'ca.situation': 'away', 'ca.education': 3, 'ca.course_area': 'health', 'ca.course': 'Enfermagem',
      'ca.profession': '', 'ca.field': 'health', 'ca.experience': 1, 'ca.income': 0, 'ca.location': 'city',
      'ca.mobility': 'maybe', 'ca.income_goal': 2, 'ca.income_min': 1, 'ca.deadline': 3, 'ca.move': 'stay',
      'ca.mode': 'onsite', 'ca.nature': ['care'], 'ca.interests': ['people'], 'ca.study': 1, 'ca.risk': 'low',
      'ca.barriers': ['confidence'],
      ...together({ 're.status': 'married', 're.fear': 'often', 're.control': ['money', 'phone'], 're.violence': ['threat'], 're.check': 'often', 're.trust': 4, 're.location': 'never' })
    }
  },
  {
    name: 'Fábio, 62, aposentado, sozinho',
    answers: {
      ...money({}),
      ...identity({ 'id.stability': 4, 'id.ambition': 1, 'id.decade': 'quiet', 'id.social': 'alone' }),
      ...dreams({ 'dr.envy': 'impact', 'dr.judged': 'nothing' }),
      'ca.situation': 'away', 'ca.education': 1, 'ca.profession': 'Aposentado', 'ca.field': 'engineering',
      'ca.experience': 7, 'ca.income': 2, 'ca.location': 'rural', 'ca.mobility': 'no', 'ca.income_goal': 2,
      'ca.income_min': 2, 'ca.deadline': 10, 'ca.move': 'stay', 'ca.mode': 'any', 'ca.nature': ['hands'],
      'ca.interests': ['outdoors'], 'ca.study': 0, 'ca.risk': 'low', 'ca.barriers': ['money'],
      ...single({ 're.children': 'no', 're.marriage': 'no' })
    }
  },
  {
    name: 'Gabriela, 27, quer morar fora e namora quem não tem ensino superior',
    answers: {
      ...money({}),
      ...identity({ 'id.values': ['freedom', 'achievement', 'health', 'family', 'stability'], 'id.venture': 'maybe' }),
      ...dreams({ 'dr.money': 'world', 'dr.envy': 'remote', 'dr.judged': 'nomad' }),
      'ca.situation': 'working', 'ca.education': 5, 'ca.course_area': 'tech', 'ca.course': 'Ciência de dados',
      'ca.profession': 'Analista de dados', 'ca.field': 'tech', 'ca.experience': 3, 'ca.bond': 'clt',
      'ca.income': 3, 'ca.location': 'metro', 'ca.mobility': 'yes', 'ca.income_goal': 4, 'ca.income_min': 2,
      'ca.deadline': 3, 'ca.move': 'stay', 'ca.mode': 'hybrid', 'ca.nature': ['analyze'],
      'ca.interests': ['science'], 'ca.study': 2, 'ca.risk': 'medium', 'ca.barriers': ['contacts'],
      ...together({
        're.children': 'no', 're.children_partner': 'yes', 're.abroad': 'yes', 're.partner_abroad': 'never',
        're.partner_education': 'school', 're.partner_language': 'no', 're.partner_move': 'never',
        're.partner_plans': 'reservations', 're.location': 'never'
      })
    }
  },
  {
    name: 'Hugo, 24, mora com os pais, tem carro e ganha pouco',
    answers: {
      ...money({ 'ca.satisfaction': 'unhappy', 'ca.housing': 'family', 'ca.alone': 'no', 'ca.vehicle': 'financed', 'ca.pension': 'no', 'ca.savings': 'none' }),
      ...identity({}),
      ...dreams({}),
      'ca.situation': 'working', 'ca.education': 2, 'ca.profession': 'Vendedor', 'ca.field': 'business',
      'ca.experience': 1, 'ca.bond': 'informal', 'ca.income': 1, 'ca.location': 'city', 'ca.mobility': 'maybe',
      'ca.income_goal': 3, 'ca.income_min': 2, 'ca.deadline': 3, 'ca.move': 'unsure', 'ca.mode': 'onsite',
      'ca.nature': ['sell'], 'ca.interests': ['money'], 'ca.study': 1, 'ca.risk': 'medium', 'ca.barriers': ['money'],
      ...single({})
    }
  },
  {
    name: 'Iara, 21, sem habilitação e parcelando o celular',
    answers: {
      ...money({ 'ca.housing': 'family', 'ca.alone': 'no', 'ca.license': 'want', 'ca.installments': ['phone', 'computer'] }),
      ...identity({}),
      ...dreams({}),
      'ca.situation': 'both', 'ca.education': 4, 'ca.course_area': 'business', 'ca.course': 'Logística',
      'ca.profession': 'Atendente', 'ca.field': 'business', 'ca.experience': 1, 'ca.bond': 'clt', 'ca.income': 1,
      'ca.location': 'metro', 'ca.mobility': 'maybe', 'ca.income_goal': 2, 'ca.income_min': 1, 'ca.deadline': 3,
      'ca.move': 'stay', 'ca.mode': 'hybrid', 'ca.nature': ['lead'], 'ca.interests': ['people'], 'ca.study': 2,
      'ca.risk': 'low', 'ca.barriers': ['money'],
      ...single({})
    }
  },
  {
    name: 'Kátia, 26, atendente por contrato, sem profissão',
    answers: {
      ...money({
        'ca.trade': 'no', 'ca.savings': 'none', 'ca.pension': 'yes', 'ca.housing': 'family', 'ca.alone': 'no',
        'ca.family_relation': 'disapprove', 'ca.leave_home': 'none', 'ca.installments': ['phone', 'computer'], 'ca.vehicle': 'financed'
      }),
      ...identity({}),
      ...dreams({}),
      'ca.situation': 'working', 'ca.education': 2, 'ca.profession': 'Atendente', 'ca.field': 'business',
      'ca.experience': 3, 'ca.bond': 'contract', 'ca.income': 1, 'ca.location': 'city', 'ca.mobility': 'maybe',
      'ca.income_goal': 3, 'ca.income_min': 1, 'ca.deadline': 3, 'ca.move': 'unsure', 'ca.mode': 'onsite',
      'ca.nature': ['care'], 'ca.interests': ['people'], 'ca.study': 1, 'ca.risk': 'low', 'ca.barriers': ['knowledge'],
      ...single({})
    }
  },
  {
    name: 'Lucas, 23, sonha alto e passa as noites jogando',
    answers: {
      ...money({ 'ca.trade': 'no', 'ca.housing': 'family', 'ca.alone': 'no', 'ca.screen': 3, 'ca.screen_excess': 'yes' }),
      ...identity({ 'id.ambition': 9, 'id.discipline': 'dropped' }),
      ...dreams({}),
      'ca.situation': 'working', 'ca.education': 2, 'ca.profession': 'Repositor', 'ca.field': 'business',
      'ca.experience': 1, 'ca.bond': 'clt', 'ca.income': 1, 'ca.location': 'metro', 'ca.mobility': 'maybe',
      'ca.income_goal': 4, 'ca.income_min': 2, 'ca.deadline': 3, 'ca.move': 'unsure', 'ca.mode': 'remote',
      'ca.nature': ['create'], 'ca.interests': ['gadgets'], 'ca.study': 1, 'ca.risk': 'medium', 'ca.barriers': ['unclear'],
      ...together({ 're.status': 'casual', 're.satisfaction': 2 })
    }
  },
  {
    name: 'Marcos, 25, solteiro, mora com os pais e gasta tudo em jogos',
    answers: {
      ...money({
        'ca.housing': 'family', 'ca.alone': 'tight', 'ca.family_relation': 'tense', 'ca.home_env': ['noise', 'persecution'],
        'ca.leave_home': 'intention', 'ca.savings': 'none', 'ca.spending': ['games'], 'ca.screen': 3, 'ca.screen_excess': 'some'
      }),
      ...identity({}),
      ...dreams({ 'dr.search': ['tech'] }),
      'ca.situation': 'working', 'ca.education': 3, 'ca.course_area': 'tech', 'ca.course': 'Informática',
      'ca.profession': 'Técnico de informática', 'ca.field': 'tech', 'ca.experience': 3, 'ca.bond': 'clt',
      'ca.income': 2, 'ca.location': 'city', 'ca.mobility': 'maybe', 'ca.income_goal': 3, 'ca.income_min': 2,
      'ca.deadline': 3, 'ca.move': 'stay', 'ca.mode': 'remote', 'ca.nature': ['analyze'], 'ca.interests': ['gadgets'],
      'ca.study': 2, 'ca.risk': 'low', 'ca.barriers': ['confidence'],
      ...single({ 're.children': 'no' })
    }
  },
  {
    name: 'João, 30, quer filhos, namora à distância, insatisfeito e desconfiado',
    answers: {
      ...money({}),
      ...identity({ 'id.hours': '46to60' }),
      ...dreams({}),
      'ca.situation': 'working', 'ca.education': 5, 'ca.course_area': 'engineering', 'ca.course': 'Engenharia',
      'ca.profession': 'Engenheiro', 'ca.field': 'engineering', 'ca.experience': 3, 'ca.bond': 'clt',
      'ca.income': 3, 'ca.location': 'metro', 'ca.mobility': 'no', 'ca.income_goal': 3, 'ca.income_min': 2,
      'ca.move': 'stay', 'ca.mode': 'onsite', 'ca.nature': ['analyze'], 'ca.interests': ['science'],
      'ca.study': 1, 'ca.risk': 'low', 'ca.barriers': ['time'],
      ...together({
        're.distance': 'yes', 're.duration': 3, 're.children': 'yes', 're.satisfaction': 2, 're.betrayal': 4,
        're.shared': ['none'], 're.reunion': 'none', 're.mover': 'never', 're.visits': 'rarely', 're.contact': 2
      })
    }
  }
];
