# Acessibilidade visual na liturgia

Transforma os slides do culto em uma página de leitura para pessoas com baixa visão,
para abrir no celular ou tablet durante o culto.

## Endereços

- Preparar a liturgia: https://pastorgustavoielb.github.io/Acessibilidade-visual/preparar.html
- Página de leitura: https://pastorgustavoielb.github.io/Acessibilidade-visual/

Atenção: o "A" de "Acessibilidade" é maiúsculo no endereço.

## Como usar

**Quem prepara o culto**

1. Abra a página de preparação (endereço acima).
2. Clique em **Importar slides** e escolha o `.pptx` do culto (ou cole o texto).
3. Revise o texto: cada slide é separado por uma linha `---`.
   - `# Título` marca uma parte do culto (o título do slide do PowerPoint já vira isso).
   - `P:` (pastor), `L:` (leitor), `C:` / `Todos:` (congregação). As falas da congregação ficam destacadas.
4. Clique em **Publicar no link fixo**. Em 1 ou 2 minutos, o link fixo
   (https://pastorgustavoielb.github.io/Acessibilidade-visual/) passa a mostrar a nova liturgia.
   - Na primeira vez em cada computador, a página pede uma chave do GitHub (token *fine-grained*
     só para este repositório; em *Permissions → Add permissions*, adicione **Contents** com acesso **Read and write**). O passo a passo está na própria página.
   - A liturgia publicada fica no arquivo `liturgia.json`, no branch `main`.
   - Também dá para usar **Gerar link avulso**, que põe o texto dentro do próprio link e não precisa de chave.

**Quem lê**

Abre o link no celular. A página tem:

- Letras grandes, com botões **A−** e **A+** (até 140 px).
- 5 combinações de cores de alto contraste (amarelo no preto é a padrão).
- Modo **um slide por vez**, com botões grandes de Voltar/Avançar ou deslizando o dedo, e modo de **rolagem contínua**.
- Lista **Partes** para pular direto para uma parte do culto.
- **Ouvir**: lê o slide em voz alta (fone de ouvido recomendado).
- A tela não apaga sozinha, e a página guarda as preferências e o ponto da leitura.

O link fixo confere a cada 2 minutos (e sempre que a página volta para a tela) se há uma liturgia nova.
Sem internet, ele mostra a última liturgia que recebeu.

## Publicação

São arquivos estáticos (`index.html`, `preparar.html`, `comum.js`). Podem ser publicados no
GitHub Pages ou em qualquer hospedagem simples.
