# Roadmap

O que vem a seguir no Alfie, em ordem. Cada item vira um ou mais PRs; o que já saiu está no
[CHANGELOG](../CHANGELOG.md).

Legenda: `[ ]` pendente · `[~]` em parte · `[x]` feito

## Já feito

- [x] **Consertar a base (1.1.0)**: troca automática de modelo do Gemini, perguntas que seguem a vaga, histórico que grava, chave fora da URL e no cofre do celular
- [x] **Cara de produto (1.1.0)**: temas claro e escuro, configuração inicial, ajustes, resultado com plano de estudo, lint, testes, CI e release-please
- [x] **Fim da sessão (1.1.1)**: concluir não avisa mais que as respostas serão perdidas

## Agora — Confiança

- [x] **Textos honestos**: dizer o que vai para o Gemini, de onde vem a nota e quantas perguntas foram respondidas, sem prometer que a pessoa está pronta para a vaga
- [x] **Não perder trabalho**: salvar a cada resposta, guardar o rascunho e continuar a sessão depois
- [~] **Acessibilidade**: contraste, área de toque e nomes para o leitor de tela estão prontos; falta a revisão com TalkBack e VoiceOver num aparelho
- [x] **Tela pequena**: campo da vaga e mensagens de erro sempre visíveis, sem texto cortado

## Depois — Qualidade e distribuição

- [ ] **Teste de ponta a ponta no CI**: Playwright contra o `expo export --platform web`, com o Gemini simulado
- [~] **Teste das telas**: só o caminho da sessão (salvar, sair, continuar e concluir) tem teste
- [ ] **Conferir no aparelho**: SecureStore, confirmação nativa e o bloqueio de voltar no meio da sessão só foram testados na web
- [ ] **`eas.json` e build de Android e iOS**, com o `projectId` do EAS real (o de hoje é um texto fixo)
- [ ] **Publicar a versão web** com o export estático
- [ ] **Ícone e splash novos** no tema claro e escuro
- [ ] **Atualizar para o Expo SDK mais novo**
- [ ] **Limpar o `node_modules` do histórico do Git** (`git filter-repo`): ele saiu da árvore, mas o clone ainda baixa os commits antigos

## Mais adiante — Treino mais rico

- [ ] Responder por voz, com transcrição
- [ ] Vagas salvas, para treinar várias candidaturas em paralelo
- [ ] Tempo por resposta, como numa entrevista real
- [ ] Gráfico de evolução por tema ao longo das sessões
- [ ] Exportar o resultado em PDF
- [ ] Entrevista em inglês, com o idioma escolhido nos Ajustes
