# Projeto Espelho

## Resumo
Aplicação web estática (HTML, CSS, JS puro) de autoconhecimento, carreira e relacionamentos.
Questionários adaptativos; tudo processado no navegador. Publicada no GitHub Pages.
- Especificação: `docs/ESPECIFICACAO.md`
- Plano: `docs/PLANO.md`
- Repositório público: nilberthsouza/projeto-espelho
- Project: https://github.com/users/nilberthsouza/projects/5

## Última tarefa
2026-12-12: versões curta/média/completa (`level`, `deepenIf`) e conta do salário (`salary-engine.js`;
percentuais e fontes em `career.json`, revisar quando o BC publicar novos). Incoerências novas publicadas.
README com a compatibilidade explicada e imagens do tema atual.
Pendente: #25, testar com leitor de tela (NVDA ou Narrador) e teclado em todas as telas.

## Comandos
- `npm start` (http://localhost:4173) e `npm test`

## Instruções
- Este arquivo tem no máximo 60 linhas. Atualize "Última tarefa" ao terminar cada trabalho.
- Ao concluir um item, risque-o em `docs/PLANO.md` (`~~item~~`), feche a issue e mova no Project.
- NUNCA adicione o Claude como colaborador, autor ou coautor no GitHub: sem `Co-Authored-By`
  em commits e sem rodapé "Generated with" em PRs e issues.
- O repositório é público: nada de dados pessoais, segredos ou e-mail real nos commits.
- Sem backend, APIs externas, analytics ou dependências sem justificativa técnica.
- Respostas do usuário nunca saem do navegador nem entram em URLs.
- Perguntas e regras ficam em JSON (`assets/data/`), independentes da interface.
- Texto do usuário entra no DOM só como texto (nunca `innerHTML`).
- Todo motor tem teste. Interface e textos em português.
