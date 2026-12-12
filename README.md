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

## Como funciona a compatibilidade

Duas pessoas comparam respostas sem conta e sem servidor. Uma gera um código, envia pelo canal que quiser, e a outra cola no próprio navegador.

```mermaid
flowchart LR
  A[Respostas da pessoa A] --> B[Escolhe os grupos] --> C[Código ESP1]
  C -->|enviado por mensagem| D[Pessoa B cola o código]
  E[Respostas da pessoa B] --> F[Comparação no navegador de B]
  D --> F
```

### 1. O que entra no código

Só entram os grupos que a pessoa marcar, e ela pode conferir cada valor antes de gerar.

| Grupo | Conteúdo |
| --- | --- |
| Projeto de vida | filhos, casamento, morar fora |
| Prioridades | a ordem do que mais importa |
| Jeito de ser e decidir | indicadores de 0 a 100 (estabilidade, risco, família, autonomia e outros) |
| Trabalho e rotina | mudança de cidade, horas por semana, risco profissional, modalidade |
| Sonhos | temas de aspiração que apareceram pelo menos três vezes |

Nunca entram: nomes, textos digitados, renda, salário, profissão, escolaridade e respostas sobre a relação atual.

Nas versões curta e média do questionário, parte desses itens não é perguntada. O que faltar aparece como "dados insuficientes".

### 2. O formato

```
ESP1.eyJhYnJvYWQiOiJtYXliZSIsImNoaWxkcmVuIjoieWVzIn0.aWF_xmGzKFXTtPMTjyaifg
│    │                                               └ soma de verificação (SHA-256, 16 bytes)
│    └ respostas em JSON, em base64url: {"abroad":"maybe","children":"yes"}
└ versão do formato
```

- **Não é criptografia:** quem tiver o código lê o conteúdo.
- **A soma detecta corrupção**, como um caractere trocado ou um trecho cortado. Ela não prova autoria: quem quiser pode editar o conteúdo e gerar um código novo.
- Aspas, quebras de linha e texto copiado junto são ignorados. Cada campo recebido é conferido contra o que o app conhece, e um valor desconhecido invalida o código.

### 3. A comparação

Cada item presente nos dois lados recebe uma semelhança de 0 a 1:

| Tipo de item | Como se mede |
| --- | --- |
| Alternativas em ordem (sim, talvez, não) | distância entre as posições; "tanto faz" combina com qualquer uma |
| Indicadores | 1 − diferença ÷ 100 |
| Ordem de prioridades | distância entre as posições de cada prioridade |
| Temas de sonhos | temas em comum ÷ total de temas |

A proximidade de cada grupo é a média ponderada dos seus itens, de 0 a 100:

| Proximidade | Leitura |
| --- | --- |
| 70 ou mais | Próximos |
| 40 a 69 | Há diferenças |
| abaixo de 40 | Bem diferentes |
| nada em comum | Dados insuficientes |

Um item com semelhança a partir de 0,65 é listado como convergência; abaixo disso, como divergência, com uma pergunta para o casal conversar. Alguns itens têm um limite próprio para irem a **"Conversem sobre isto primeiro"**, para que uma diferença grande não desapareça na média: por exemplo, um querer filhos e o outro não.

Exemplo no grupo Projeto de vida:

| Item | Peso | Pessoa A | Pessoa B | Semelhança |
| --- | --- | --- | --- | --- |
| Filhos | 3 | quer | não sabe | 0,5 |
| Casamento | 2 | quer | quer | 1 |
| Morar fora | 2 | quer | quer | 1 |

(3 × 0,5 + 2 × 1 + 2 × 1) ÷ 7 = **79, "Próximos"**. Mesmo assim, filhos aparece como divergência a conversar.

### O que o resultado não é

- Não existe nota geral nem chance de o relacionamento dar certo.
- Diferenças podem conviver bem, e semelhanças não garantem nada.
- Se as respostas indicarem medo, controle ou violência, a comparação é desativada e o app mostra canais de ajuda.

As regras estão em [`compatibility.json`](assets/data/compatibility.json) e o cálculo em [`compatibility-engine.js`](assets/js/compatibility-engine.js) e [`profile-encoder.js`](assets/js/profile-encoder.js).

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
