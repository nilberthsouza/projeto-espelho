# Projeto Espelho

Aplicação web estática de autoconhecimento. As perguntas mudam conforme as respostas, e o resultado mostra o que parece não fechar entre o que você diz querer e o que você faz.

**Acesse:** https://nilberthsouza.github.io/projeto-espelho/

![Página inicial](docs/img/inicio.png)

| Pergunta adaptativa | Relatório |
| --- | --- |
| ![Pergunta](docs/img/pergunta.png) | ![Relatório](docs/img/relatorio.png) |

## O que já faz

- Questionário adaptativo com os módulos **Identidade**, **Sonhos e propósito**, **Carreira** e **Relacionamentos**.
- Detector de contradições, com investigação antes do relatório.
- Indicadores por dimensão com nível de confiança (Certo, Provável, Hipótese) ou "dados insuficientes".
- Hipóteses de aspiração com as evidências usadas e opção de contestar.
- Carreira: coerência entre formação, experiência, renda, setor, localização, estudo e risco, com caminhos possíveis, competências e limites.
- Relacionamentos: reciprocidade, confiança, respeito, comunicação, projeto de vida e distância, com limites e confiança. Sinais de violência ou coerção acionam um protocolo de segurança com canais de ajuda.
- Compatibilidade: código com os grupos que você escolher (sem texto livre, renda ou dados sobre a relação atual) e comparação por dimensão no navegador, sem nota geral. O código não é criptografado: quem o tiver lê o conteúdo.
- Contradições entre módulos e simulador "E se…", com cenários condicionais (nunca previsões).
- Diferenças do casal pouco conversadas (morar fora, mudança, apoio, filhos, crenças) e choques entre objetivos e uso do dinheiro, sempre como perguntas.
- Três versões (curta, média e completa): a curta faz o essencial e aprofunda conforme as respostas.
- Conta de quanto o salário precisaria crescer até a meta, comparando ficar na empresa e trocar de emprego, com fontes do Banco Central.
- Tema branco ou preto, com botão no topo.
- Salvamento local opcional, exportação em Markdown e JSON, apagar tudo.

A revisão com leitor de tela e os próximos passos estão no [plano de implementação](docs/PLANO.md) e no [Project](https://github.com/users/nilberthsouza/projects/5).

## Privacidade

Suas respostas são processadas exclusivamente no seu navegador. Não há cadastro, banco de dados, analytics nem API externa, e a política de segurança da página (CSP) bloqueia envios para outros servidores. A hospedagem (GitHub Pages) ainda pode registrar dados técnicos de acesso.

## Rodar localmente

Sem dependências. Requer Node 20 ou mais recente.

```bash
npm start   # http://localhost:4173
npm test    # motores, integridade das perguntas e contraste
npm run coverage   # percursos possíveis em cada módulo
```

## Estrutura

```
assets/js/    motores (perguntas, decisão, pontuação, carreira, relacionamentos, compatibilidade, futuros, relatório, armazenamento) e interface
assets/data/  perguntas e regras em JSON
tests/        testes com o executor nativo do Node
docs/         especificação e plano
```

## Aviso

Não é diagnóstico psicológico, previsão nem aconselhamento profissional.
