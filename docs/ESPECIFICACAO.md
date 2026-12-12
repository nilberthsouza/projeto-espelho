# Especificação (versão 1.0)

> O objetivo não é dizer às pessoas como viver. É ajudá-las a enxergar com clareza a distância entre quem são, quem desejam ser e as decisões que estão tomando para chegar lá.

## Requisitos fundamentais
Estática, GitHub Pages, HTML/CSS/JS puro, sem backend, banco, conta, coleta de respostas ou API obrigatória. Questionários adaptativos com milhares de trajetórias, resultados individualizados, código compartilhável, comparação entre duas pessoas, armazenamento local opcional, exportação, responsividade, acessibilidade e testes dos motores.

## Privacidade
Aviso antes do questionário. Respostas ficam no navegador; nada de analytics ou IA externa; nada pessoal em URLs; apagar e exportar; informar que a hospedagem pode registrar dados técnicos; não guardar dado sensível desnecessário; códigos compartilháveis limitados e controlados pelo usuário.

## Questionários
Cada pergunta: id, texto, tipo, alternativas, dimensões, condições de exibição, ramificação, indicadores, peso, perguntas seguintes e interpretações. Tipos: escolha única, múltipla, escala numérica, concordância, texto, ordenação, comparação de cenários, hipotética, condicional, aprofundamento e validação. Contradições são investigadas antes do diagnóstico, sem presumir que uma resposta invalida a outra.

## Módulos
- **Identidade:** valores, comportamento, sociabilidade, autonomia, risco, ambição, disciplina, organização, curiosidade, reconhecimento, estabilidade, dinheiro, trabalho, família, futuro. Sem rótulos clínicos.
- **Sonhos e propósito:** perguntas indiretas (interesses, admiração, inveja, desejos, projetos abandonados) que geram hipóteses validadas com o usuário.
- **Carreira:** situação atual (escolaridade, formação, profissão, renda, vínculo, região), ambições financeiras, setores, modalidade, natureza do trabalho e interesses. Motor de coerência entre formação, experiência, renda, setor, localização, estudo, risco e objetivos. Saída: compatibilidade, caminhos, incoerências, competências, barreiras, formação, transição, riscos e cenários.
- **Relacionamentos:** reciprocidade, projeto de vida, qualidade (confiança, respeito, comunicação, segurança) e distância. Recomendações com justificativa, limites e confiança. Não presumir traição; escolaridade e renda não são incompatibilidade automática. Violência, coerção ou ameaça: prioridade de segurança, sem recomendar confronto.
- **Contradições:** cruzam módulos e são apresentadas como pergunta.
- **Simulador de futuros:** cenários condicionais, nunca previsões.

## Compatibilidade
Perfil estruturado vira código; a outra pessoa importa e compara no navegador. Vetores normalizados, pesos, similaridade ponderada e regras para incompatibilidades importantes. SHA-256 apenas para integridade. Sem respostas discursivas ou identificadores no código, com controle das dimensões compartilhadas e aviso de que quem tiver o código lê o conteúdo. Não é probabilidade de sucesso.

## Pontuação
Multidimensional, nunca uma nota única. Diferenciar compatibilidade, incompatibilidade, dados insuficientes, contradição e hipótese. Confiança: Certo (declarado), Provável (vários indicadores), Hipótese (a validar).

## Interface
Minimalista, lúdica e séria, uma pergunta por vez, progresso, voltar, salvamento local. Telas: início, privacidade, introdução, módulos, questionário, contradições, resultados, relatório, código, comparação, dados.

## Arquitetura
Motores separados: Question, Decision, Scoring, Compatibility, Profile Encoder, Report Generator, Storage Manager. Perguntas em JSON, regras declarativas, ids únicos, validação de integridade, sem ciclos ou becos sem saída, cobertura medida pelo grafo.

## Ética
Não diagnosticar transtornos; não presumir comportamento futuro ou traição; não tratar diferença socioeconômica como inferioridade; não recomendar término por uma variável; compatibilidade não garante sucesso; mostrar incerteza e evidências; separar fato de inferência; permitir contestar.
