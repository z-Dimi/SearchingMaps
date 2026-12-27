---
version: alpha
name: SearchingMaps
description: Painel escuro para busca de empresas no mapa.
colors:
  bg: "#0A0A0B"
  surface: "#141416"
  surface-raised: "#1E1E22"
  border: "#2C2C31"
  text: "#F4F4F5"
  muted: "#A1A1AA"
  primary: "#D4232D"
  primary-deep: "#8F0F17"
  accent-text: "#FF6B72"
  on-primary: "#FFFFFF"
typography:
  display:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.02em
  title:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.01em
  body:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
  metric:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.03em
  caption:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4
rounded:
  sm: 8px
  md: 12px
  lg: 16px
  full: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
components:
  page:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.text}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    height: 48px
  button-primary-gradient-end:
    backgroundColor: "{colors.primary-deep}"
    textColor: "{colors.on-primary}"
  button-secondary:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    height: 40px
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    height: 44px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 24px
  modal:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 24px
  hint:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  error-text:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accent-text}"
  divider:
    backgroundColor: "{colors.border}"
---

# SearchingMaps

## Overview

Painel de trabalho para montar listas de empresas. Escuro, direto, com um único destaque vermelho que
aponta a ação principal. O formato deste arquivo segue a especificação DESIGN.md do Google
(cópia em `docs/design/design-md-spec.md`). Os tokens acima são a fonte da verdade; no CSS eles viram
variáveis em `engine/ui/css/tokens.css`.

## Colors

- **Preto (`bg`)** é o fundo da página. **Cinzas** (`surface`, `surface-raised`, `border`) separam camadas.
- **Vermelho (`primary`)** é reservado para a ação principal, o progresso e o foco.
  `primary-deep` só existe como fim de degradê. Texto vermelho sobre fundo escuro usa `accent-text`.
- **Degradê principal:** `linear-gradient(135deg, primary, primary-deep)`, apenas no botão principal e na
  barra de progresso.
- **Brilho de fundo:** radial vermelho a 18% de opacidade no topo da página, sumindo em fade.

## Typography

Inter variável, servida pelo próprio motor (`engine/ui/fonts/`, licença OFL). `display` no título da
página, `metric` no número de lugares, `title` em cards e modais, `body` no texto, `label` em rótulos e botões, `caption` em apoio.
Números de progresso e datas usam `font-variant-numeric: tabular-nums`.

## Layout

Coluna central de até 960 px, com 16 px de margem lateral no celular e 24 px acima de 560 px. Escala de
espaços de 4 px (`spacing`). Card com padding de 24 px (16 px abaixo de 560 px); 32 px entre seções;
8 a 16 px entre itens de um mesmo grupo. Os campos "O quê" e "Onde" ficam lado a lado acima de 720 px.

## Elevation & Depth

Cards usam borda de 1 px `border`, sem sombra. Só modal e lista suspensa têm sombra. O cabeçalho é
translúcido com desfoque.

## Shapes

`sm` para campos e botões secundários, `md` para o botão principal e a lista suspensa, `lg` para cards e
modais, `full` para chips e barra de progresso.

## Components

- **Botão principal:** um por tela, com degradê.
- **Botão de destaque:** o mesmo degradê em tamanho pequeno, para "Abrir planilha" no card da busca.
- **Ajuda:** um "?" pequeno dentro do chip; o texto aparece só ao passar o mouse ou focar.
- **Botão secundário e fantasma:** ações de apoio (baixar, configurar, cancelar). No formulário, "Iniciar busca"
  e "Configurações avançadas" têm o mesmo tamanho (240 x 48 px; largura total no celular).
- **Avisos:** só erros aparecem na tela, abaixo dos botões; confirmações ficam só para leitores de tela.
- **Chip:** opção marcável ou item escolhido (removível).
- **Card de busca:** nome, data, estado com ícone (✅ ❌ ⏸️ ⏳) e por extenso, número de lugares em destaque à esquerda, na linha das ações, progresso e ações alinhadas à direita (excluir é um ícone de lixeira).
- **Modal:** `<dialog>` nativo, fecha com Esc, com Enter nos campos e no botão de fechar.

Movimento: 150 ms em hover, 250 ms em modal, 400 ms no fade de entrada. Nada se move com
`prefers-reduced-motion`.

## Do's and Don'ts

- Faça: mostrar sempre o estado em texto ("Concluído", "Erro"), com um ícone, nunca só por cor.
- Faça: manter foco visível em tudo que é clicável.
- Não faça: introduzir cores, raios ou espaços fora dos tokens.
- Não faça: usar vermelho como decoração em texto corrido.
- Não faça: carregar fontes, scripts ou estilos de outros domínios.
