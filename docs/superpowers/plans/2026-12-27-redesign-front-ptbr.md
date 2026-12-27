# Redesign do front em português: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** tela do scraper redesenhada, em português, com fonte Inter, componentes separados, modais e tema preto, cinza e vermelho.

**Arquitetura:** o HTML, o CSS e o JS saem de dentro de `engine/serve.py` (hoje uma string de ~450 linhas) e vão para `engine/ui/`, em arquivos pequenos servidos pelo próprio motor. Sem build e sem npm: CSS com variáveis e módulos ES nativos. A API e os scripts de terminal continuam iguais.

**Tech Stack:** Python 3.9+ (só biblioteca padrão), HTML, CSS, JavaScript (módulos ES), Chrome via `engine/cdp.py` para os testes de tela.

**Spec:** o pedido abaixo; a Task 1 grava as decisões visuais em `DESIGN.md`.

> "Alterar o front: fonte Inter, layout moderno, redesenhar, modais, componentização, tamanhos de bordas, padding e margins padrão. Traduza para o português. Traga o .md do Google de design system. Remova a seção 'supported by', github, API docs. Layout preto, cinza, vermelho, degradê, fade."

## Decisões tomadas (revise antes de executar)

1. **Não existe `.md` oficial de design system do Google Maps.** O Google publica o *formato* DESIGN.md ([google-labs-code/design.md](https://github.com/google-labs-code/design.md), versão alpha, Apache 2.0). Traremos a especificação oficial e escreveremos o nosso `DESIGN.md` nesse formato.
2. **Só tema escuro.** O tema claro atual deixa de existir.
3. **"API docs" sai só da tela.** A rota `/api/docs` continua existindo (o CI e o SETUP.md a usam).
4. **"github" inclui** o botão "Star", o "Sponsor on GitHub", a caixa "Supported by" e o aviso de nova versão. O `status` no terminal continua avisando de versões novas.
5. **Tipos de negócio:** os 201 do kit ganham versão em português. As ~4.000 categorias do Google continuam disponíveis depois deles, em inglês (não há lista em português na fonte atual).
6. **Cidades:** sem nada digitado, a tela sugere as maiores do Brasil.
7. **Documentação do repositório** (README, SETUP, docs/) fica em inglês. Só o front é traduzido.

## Global Constraints

- Python só com biblioteca padrão, compatível com 3.9.
- Nenhum passo de build, nenhuma dependência nova em tempo de execução.
- Nenhum pedido externo novo. A fonte Inter é servida pelo próprio motor. O único externo na tela é a lista de categorias que já existe.
- Sem `innerHTML` e sem atributos `style=""` no HTML (CSP sem `unsafe-inline`).
- Todo texto visível em pt-BR.
- IDs de elementos preservados: `f what where what-opts where-opts whats wheres email socials browser-sites zoom lang country depth max_time reviews verify proxies key go msg jobs`.
- Raios, espaçamentos e cores só pelas variáveis de `tokens.css`.
- `LICENSE` e `CREDITS.md` ficam intactos (AGPL-3.0).
- Commits locais no branch `redesign-ptbr`, sem push.
- Linha de base antes das mudanças: `python engine/test_engine.py` roda 103 testes, com 5 pulados e 1 erro já existente no Windows (`LoopTwo.test_chrome_that_dies_is_started_again`, `PermissionError`). Critério: nenhuma falha nova.

## Review Focus

1. Com `SCRAPER_API_KEY` definida, CSS, JS e fontes precisam carregar sem chave; senão a página abre sem estilo e não consegue nem pedir a chave. (Task 2)
2. `Enter` num campo dentro do modal de configurações fecha o modal e **não** inicia uma busca. (Task 5)
3. Campo inválido dentro de um modal fechado (ex.: profundidade vazia): ao iniciar, o modal abre e mostra o erro, em vez de o botão não fazer nada. (Task 5)
4. A lista atualiza a cada 3 s: com o modal "Excluir" aberto, confirmar exclui a busca que foi clicada, mesmo que outra tenha aparecido. (Task 5)
5. Nome de busca ou erro muito longo em tela de 375 px não cria rolagem horizontal. (Task 4)

## Estrutura de arquivos

```
DESIGN.md                         tokens e regras visuais (formato do Google)
docs/design/design-md-spec.md     cópia da especificação oficial
engine/webui.py                   monta a página e entrega os arquivos de ui/
engine/ui/index.html              estrutura da página e dos modais
engine/ui/css/tokens.css          cores, raios, espaços, tipografia, movimento
engine/ui/css/base.css            reset, @font-face, elementos básicos
engine/ui/css/layout.css          cabeçalho, hero, grid, responsivo
engine/ui/css/components.css      botão, campo, chip, card, modal, progresso
engine/ui/js/main.js              liga tudo
engine/ui/js/api.js               chamadas à API e chave
engine/ui/js/format.js            funções puras: nomes, progresso, traduções
engine/ui/js/search-form.js       formulário de busca
engine/ui/js/jobs-list.js         lista de buscas
engine/ui/js/components/          combobox.js, tags.js, modal.js, job-card.js
engine/ui/fonts/                  Inter (woff2) e licença OFL
engine/presets/business-types.pt-BR.json
engine/test_webui.py              testes de entrega e conteúdo
engine/test_ui_live.py            testes no Chrome real
engine/test_ui_format.mjs         testes das funções puras (node --test)
```

---

### Task 1: Design system e fonte Inter

**Files:**
- Create: `DESIGN.md`, `docs/design/design-md-spec.md`, `engine/ui/fonts/inter-latin.woff2`, `engine/ui/fonts/inter-latin-ext.woff2`, `engine/ui/fonts/OFL.txt`

**Interfaces:**
- Produces: os nomes de tokens abaixo, que a Task 4 transforma em variáveis CSS (`colors.surface` vira `--color-surface`, `rounded.md` vira `--radius-md`, `spacing.lg` vira `--space-lg`).

- [ ] **Step 1: Criar o branch**

Run: `git checkout -b redesign-ptbr`

- [ ] **Step 2: Baixar a especificação oficial**

De `https://raw.githubusercontent.com/google-labs-code/design.md/main/docs/spec.md` para `docs/design/design-md-spec.md`, com uma primeira linha em comentário HTML citando a origem e a licença Apache 2.0.

- [ ] **Step 3: Baixar a Inter**

```bash
mkdir -p engine/ui/fonts
curl -sfL -o engine/ui/fonts/inter-latin.woff2 "https://cdn.jsdelivr.net/fontsource/fonts/inter:vf@latest/latin-wght-normal.woff2"
curl -sfL -o engine/ui/fonts/inter-latin-ext.woff2 "https://cdn.jsdelivr.net/fontsource/fonts/inter:vf@latest/latin-ext-wght-normal.woff2"
curl -sfL -o engine/ui/fonts/OFL.txt "https://raw.githubusercontent.com/rsms/inter/master/LICENSE.txt"
```
Expected: cerca de 47 KB e 85 KB; `OFL.txt` contém "SIL OPEN FONT LICENSE".

- [ ] **Step 4: Escrever `DESIGN.md`**

Front matter com estes valores, seguido das seções em prosa na ordem da especificação (Overview, Colors, Typography, Layout, Elevation, Shapes, Components, Do's and Don'ts), em português:

```yaml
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
  display: { fontFamily: Inter, fontSize: 32px, fontWeight: 700, lineHeight: 1.2, letterSpacing: -0.02em }
  title:   { fontFamily: Inter, fontSize: 20px, fontWeight: 600, lineHeight: 1.3, letterSpacing: -0.01em }
  body:    { fontFamily: Inter, fontSize: 16px, fontWeight: 400, lineHeight: 1.5 }
  label:   { fontFamily: Inter, fontSize: 14px, fontWeight: 500, lineHeight: 1.4 }
  caption: { fontFamily: Inter, fontSize: 13px, fontWeight: 400, lineHeight: 1.4 }
rounded: { sm: 8px, md: 12px, lg: 16px, full: 999px }
spacing: { xs: 4px, sm: 8px, md: 12px, lg: 16px, xl: 24px, 2xl: 32px, 3xl: 48px }
components:
  button-primary: { backgroundColor: "{colors.primary}", textColor: "{colors.on-primary}", rounded: "{rounded.md}", height: 48px }
  button-secondary: { backgroundColor: "{colors.surface-raised}", textColor: "{colors.text}", rounded: "{rounded.sm}", height: 40px }
  input: { backgroundColor: "{colors.surface-raised}", textColor: "{colors.text}", rounded: "{rounded.sm}", height: 44px }
  card: { backgroundColor: "{colors.surface}", textColor: "{colors.text}", rounded: "{rounded.lg}", padding: 24px }
  modal: { backgroundColor: "{colors.surface}", textColor: "{colors.text}", rounded: "{rounded.lg}", padding: 24px }
---
```

Regras que a prosa precisa fixar:
- Degradê principal: `linear-gradient(135deg, {primary}, {primary-deep})`, só no botão principal e na barra de progresso.
- Brilho de fundo: radial vermelho a 18% de opacidade no topo da página, sumindo em fade.
- Movimento: 150 ms em hover, 250 ms em modal, 400 ms no fade de entrada; nada se move com `prefers-reduced-motion`.
- Cards usam borda de 1 px `border`, sem sombra; só modal e lista suspensa têm sombra.
- Card com padding 24 px (16 px abaixo de 560 px).
- Estado nunca é indicado só por cor: sempre com texto.

- [ ] **Step 5: Validar**

Run: `npx -y @google/design.md@0.4.0 lint DESIGN.md`
Expected: zero erros.

- [ ] **Step 6: Commit** `docs: design system e fonte Inter`

---

### Task 2: Componentizar a página (sem mudança visual)

**Files:**
- Create: `engine/webui.py`, `engine/ui/index.html`, `engine/ui/css/{tokens,base,layout,components}.css`, todos os `.js` da estrutura, `engine/test_webui.py`, `engine/test_ui_live.py`
- Modify: `engine/serve.py` (remover `PAGE`; `guard` e `do_GET`), `engine/test_engine.py:504-515` e `:1287-1332`

**Interfaces (produces):**

```python
# engine/webui.py
def asset(path: str) -> tuple[bytes, str] | None   # "/ui/css/base.css" -> (bytes, "text/css; charset=utf-8")
def render_page(config: dict) -> str               # index.html com __CONFIG__ e __VERSION__ preenchidos
```
`asset` usa uma lista fechada, montada ao importar, com os arquivos `.css .js .woff2` de `engine/ui/`; o caminho pedido nunca é juntado ao disco. Os tipos são fixados no código (não usar `mimetypes`: o registro do Windows pode trocar o tipo de `.js`).

A configuração vai em `<script type="application/json" id="config">__CONFIG__</script>`, com `<` escapado como `\u003c`. Chaves: `version`, `types`, `categories`.

```js
// api.js
export function api(method, path, body)        // Promise<Response>; em 401 dispara o evento 'gmskit:unauthorized'
export function getKey()                       // string
export function setKey(value)
// format.js
export function fileName(job)                  // "bakery-in-portland-or-c063a815"
export function describeProgress(job)          // { state: string, detail: string }
export function translateMessage(message)      // string
// components/
export function createCombobox({ input, listbox, source, choose, onError })  // source(q, show); choose(item)
export function renderTags(container, list)    // list é alterada ao remover
export function jobCard(job, { onDownload, onDelete })  // HTMLElement
export function confirmDialog({ title, message, confirmLabel })  // Promise<boolean>
// telas
export function initSearchForm({ types, onStarted })
export function initJobs()                     // { refresh() }
```

CSP da rota `/`:
`default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self' https://raw.githubusercontent.com https://api.github.com; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`

`guard`: caminhos que começam com `/ui/` ficam isentos da chave (Host e Origin continuam valendo).

- [ ] **Step 1: Escrever os testes que falham** em `engine/test_webui.py` (`import test_engine` e herdar de `test_engine.Server`; para o caso com chave, `key = "s3cret"` na subclasse)

```python
def test_assets_are_served_with_fixed_types(self):
    for path, ctype in (("/ui/js/main.js", "text/javascript; charset=utf-8"),
                        ("/ui/css/tokens.css", "text/css; charset=utf-8"),
                        ("/ui/fonts/inter-latin.woff2", "font/woff2")):
        code, body, r = self.call("GET", path)
        self.assertEqual((code, r.getheader("Content-Type")), (200, ctype), path)
        self.assertTrue(body)

def test_only_listed_files_are_served(self):
    for path in ("/ui/../serve.py", "/ui/%2e%2e/serve.py", "/ui/index.html", "/ui/fonts/OFL.txt", "/ui/"):
        self.assertEqual(self.call("GET", path)[0], 404, path)

def test_page_has_no_inline_code(self):
    code, body, r = self.call("GET", "/")
    page = body.decode()
    self.assertIn('<script type="module" src="/ui/js/main.js">', page)
    self.assertNotIn("<style", page)
    self.assertNotIn('style="', page)
    self.assertNotIn("__", re.sub(r'<script type="application/json".*?</script>', "", page, flags=re.S))
    self.assertIn("script-src 'self';", r.getheader("Content-Security-Policy"))
```
Na classe com chave:
```python
def test_assets_need_no_key(self):
    self.assertEqual(self.call("GET", "/ui/js/main.js")[0], 200)
    self.assertEqual(self.call("GET", "/api/v1/jobs")[0], 401)
```

- [ ] **Step 2: Teste no Chrome** em `engine/test_ui_live.py`

Uma classe base que sobe `serve.make_servers(0, store, worker)` com um `Store` temporário e um `Worker` **não iniciado** (as buscas ficam em "pending"), abre `browser.Browser()` e `cdp.Page(b.cdp, url)`, e se pula quando `browser.find_chrome()` é vazio. Auxiliares, usados também pelas Tasks 4 e 5: `create_job(name) -> str` (id), `fail_job(jid, error)` (usa o método do `Store` em `jobs.py:318-321`), `open()`, `pick(what, where)` e `press_enter(selector)`.

```python
def test_page_boots_and_lists_jobs(self):
    self.create_job("dentists in Austin")
    self.open()
    self.assertTrue(self.page.wait_for("document.querySelector('#jobs').textContent.includes('dentists in Austin')"))
```

- [ ] **Step 3: Rodar e ver falhar** — `python engine/test_webui.py` → falha com 404 em `/ui/js/main.js`.

- [ ] **Step 4: Extrair** o conteúdo de `PAGE` para os arquivos, desfazendo as chaves duplicadas (`{{` → `{`) e `\\n` → `\n`. Comportamento e aparência iguais; `serve.py` passa a chamar `webui.render_page`.

- [ ] **Step 5: Atualizar `test_engine.py`** — tirar as asserções de texto da tela (nonce, `const TYPES`, trechos de JS). Ficam só as de API, `/api/docs` e OpenAPI.

- [ ] **Step 6: Rodar tudo** — `python engine/test_webui.py && python engine/test_ui_live.py && python engine/test_engine.py` → sem falhas novas.

- [ ] **Step 7: Commit** `refactor: front separado em engine/ui`

---

### Task 3: Remover patrocínio, GitHub, API docs e aviso de versão

**Files:**
- Modify: `engine/ui/index.html`, `engine/ui/css/*`, `engine/ui/js/main.js`, `engine/serve.py` (constantes `SPONSORS` e `RELEASES`, CSP), `.github/workflows/tests.yml:63-66`
- Test: `engine/test_webui.py`

**Interfaces:** CSP passa a ter `connect-src 'self' https://raw.githubusercontent.com;`.

- [ ] **Step 1: Teste que falha**

```python
def test_no_sponsor_github_or_docs_links(self):
    code, body, r = self.call("GET", "/")
    shown = body.decode() + self.call("GET", "/ui/js/main.js")[1].decode()
    for gone in ("Supported by", "sponsor", "github.com/Mahanaicoach", "Star on GitHub", "/api/docs", "releases/latest"):
        self.assertNotIn(gone, shown)
    self.assertIn("connect-src 'self' https://raw.githubusercontent.com;", r.getheader("Content-Security-Policy"))
    self.assertEqual(self.call("GET", "/api/docs")[0], 200)
```

- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Remover** os blocos `.update`, `.stars`, `.sponsors`, o `nav`, o JS e o CSS correspondentes e as duas constantes.
- [ ] **Step 4: Trocar o passo do CI** por: `curl -s http://localhost:8080/ | grep -q '/ui/js/main.js'` e `curl -sf -o /dev/null http://localhost:8080/ui/css/tokens.css`.
- [ ] **Step 5: Rodar os testes** → passam.
- [ ] **Step 6: Commit** `feat: remove patrocínio e links externos da tela`

---

### Task 4: Redesign visual

**Files:**
- Modify: `engine/ui/index.html`, `engine/ui/css/*.css`, `engine/ui/js/components/job-card.js`, `engine/ui/js/jobs-list.js`
- Test: `engine/test_webui.py`, `engine/test_ui_live.py`

**Interfaces:**
- Consumes: tokens do `DESIGN.md`.
- Produces: classes `.card .btn .btn-primary .btn-secondary .btn-ghost .field .chip .modal .progress .job-card`.

Layout:
- Cabeçalho fixo e translúcido: marca (pino vermelho) e versão.
- Hero: título em `display`, uma linha de apoio e o brilho vermelho em fade.
- Card "Nova busca": "O quê" e "Onde" lado a lado (empilhados abaixo de 720 px), chips, botão principal com degradê.
- "Minhas buscas": cards em vez de tabela, com nome, data, estado, barra de progresso e botões.
- Largura máxima 960 px; entrada com fade de 400 ms (cards da lista só na primeira vez).
- Favicon: o mesmo pino em `#D4232D`.

- [ ] **Step 1: Testes que falham**

```python
# test_webui.py
def test_css_uses_inter_and_the_tokens(self):
    tokens = self.call("GET", "/ui/css/tokens.css")[1].decode()
    for decl in ("--color-bg: #0A0A0B", "--color-primary: #D4232D", "--radius-lg: 16px", "--space-xl: 24px"):
        self.assertIn(decl, tokens)
    self.assertIn('font-family: "Inter"', self.call("GET", "/ui/css/base.css")[1].decode())
```
```python
# test_ui_live.py
def test_no_horizontal_scroll_at_375px(self):
    jid = self.create_job("x" * 200)
    self.fail_job(jid, "y" * 400)
    self.page.send("Emulation.setDeviceMetricsOverride",
                   {"width": 375, "height": 812, "deviceScaleFactor": 1, "mobile": True})
    self.open()
    self.page.wait_for("document.querySelector('.job-card')")
    self.assertTrue(self.page.eval("document.documentElement.scrollWidth <= 375"))
```

- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Escrever o CSS e a marcação.** Em `jobs-list.js`, só redesenhar quando a resposta de `/api/v1/jobs` mudar (hoje o redesenho a cada 3 s tira o foco do teclado).
- [ ] **Step 4: Rodar os testes** → passam.
- [ ] **Step 5: Commit** `feat: novo visual escuro`

---

### Task 5: Modais

**Files:**
- Modify: `engine/ui/index.html`, `engine/ui/js/components/modal.js`, `search-form.js`, `jobs-list.js`, `main.js`, `css/components.css`
- Test: `engine/test_ui_live.py`

**Interfaces:**
- Produces: `<dialog>` nativos `dlg-advanced` (abas "Localização", "Avançado", "Proxies", no lugar dos três `<details>`), `dlg-confirm`, `dlg-key` (substitui `#keybox`), `dlg-socials-help`, `dlg-browser-help`. Atributos `data-open="<id>"` e `data-close`. `dlg-advanced` fica **dentro** do `<form id="f">`, sem `<form>` aninhado.

- [ ] **Step 1: Testes que falham**

```python
def test_enter_in_modal_does_not_start_a_search(self):
    self.open(); self.pick("Dentistas", "Austin")
    self.page.eval("document.querySelector('[data-open=dlg-advanced]').click()")
    self.press_enter("#depth")
    self.assertFalse(self.page.eval("document.querySelector('#dlg-advanced').open"))
    self.assertEqual(self.store.all(), [])

def test_invalid_field_opens_the_modal(self):
    self.open(); self.pick("Dentistas", "Austin")
    self.page.eval("document.querySelector('#depth').value = ''; document.querySelector('#go').click()")
    self.assertTrue(self.page.wait_for("document.querySelector('#dlg-advanced').open"))
    self.assertEqual(self.store.all(), [])

def test_confirm_deletes_the_clicked_job(self):
    a = self.create_job("busca A"); self.open()
    self.page.wait_for("document.querySelector('.job-card')")
    self.page.eval("document.querySelector('.job-card [data-action=delete]').click()")
    b = self.create_job("busca B"); time.sleep(3.5)
    self.page.eval("document.querySelector('#dlg-confirm [data-confirm]').click()")
    self.page.wait_for("!document.querySelector('#jobs').textContent.includes('busca A')")
    self.assertEqual([j["ID"] for j in self.store.all()], [b])
```
`press_enter` usa `Input.dispatchKeyEvent`; `pick` digita e confirma com Enter nas duas caixas. Enquanto a Task 6 não chegar, usar "Dentists" no lugar de "Dentistas".

- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.** `noValidate` no formulário; no submit, achar o primeiro campo inválido, abrir o modal e a aba dele e chamar `reportValidity()`. `depth` e `max_time` ganham `required`. `Enter` em `input` dentro de modal: `preventDefault` e fechar (o `textarea` de proxies mantém a quebra de linha). `confirm()` do navegador vira `confirmDialog`.
- [ ] **Step 4: Rodar os testes** → passam.
- [ ] **Step 5: Commit** `feat: modais de configurações, exclusão, ajuda e chave`

---

### Task 6: Tradução para português

**Files:**
- Create: `engine/presets/business-types.pt-BR.json`, `engine/test_ui_format.mjs`
- Modify: `engine/ui/index.html`, todos os `.js` com texto, `engine/serve.py` (`load_types`, `find_cities`, rota de cidades)
- Test: `engine/test_webui.py`, `engine/test_ui_format.mjs`

**Interfaces:**

```python
def load_types(folder=None, name="business-types.json") -> list
def find_cities(q, limit=20, country="US") -> list   # country só vale quando q está vazio
# GET /api/v1/cities?q=&country=BR ; valor fora de [A-Za-z]{2} vira "US"
```

Regras:
- `<html lang="pt-BR">`; campo idioma começa em `pt`; país continua seguindo a cidade.
- Palavra-chave: `tipo + ' em ' + cidade`; nome com várias: `… +2 mais`.
- A tela pede cidades com `&country=BR`; a API sem o parâmetro continua respondendo as dos EUA.
- A lista de categorias do Google entra depois das 201 em português.
- Mensagens do motor continuam em inglês na API (os scripts dependem delas); `translateMessage` traduz só na tela e devolve o original quando não reconhece.

- [ ] **Step 1: Testes que falham**

```python
def test_portuguese_types_match_the_english_list(self):
    pt = serve.load_types(name="business-types.pt-BR.json")
    self.assertEqual(len(pt), len(serve.load_types()))
    self.assertEqual(len({t.lower() for t in pt}), len(pt))
    self.assertIn("Dentistas", pt)

def test_cities_by_country(self):
    code, body, _ = self.call("GET", "/api/v1/cities?q=&country=br")
    self.assertTrue(all(c["country"] == "BR" for c in json.loads(body)))
    for q in ("/api/v1/cities?q=", "/api/v1/cities?q=&country=../x"):
        self.assertEqual(json.loads(self.call("GET", q)[1])[0]["country"], "US")

def test_page_is_portuguese(self):
    page = self.call("GET", "/")[1].decode()
    for text in ('<html lang="pt-BR">', "Nova busca", "Iniciar busca", "Minhas buscas", 'id="lang" value="pt"'):
        self.assertIn(text, page)
```
```js
// test_ui_format.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { translateMessage, describeProgress } from './ui/js/format.js';

test('traduz mensagens conhecidas, inclusive juntas', () => {
  assert.equal(translateMessage('stopped at max_time; the rows found so far are kept; 3 website(s) not checked: ran out of time'),
    'parou no tempo limite; as linhas encontradas foram mantidas; 3 site(s) não verificado(s): tempo esgotado');
  assert.equal(translateMessage('missing max time'), 'falta o tempo limite');
});
test('mensagem desconhecida passa sem mudança', () => assert.equal(translateMessage('something new'), 'something new'));
test('progresso em português', () => assert.deepEqual(
  describeProgress({ Status: 'working', Progress: { stage: 'search', keywords_done: 0, keywords_total: 2, places: 5 } }),
  { state: 'Em andamento', detail: 'busca 1 de 2 · 5 lugares' }));
```
Outros estados: `pending` "Na fila", `ok` "Concluída", `failed` "Falhou"; etapas `reviews` "lendo avaliações", `websites` "verificando sites".

`translateMessage` cobre também: avaliações incompletas (as duas causas), "Google answered with its unusual-traffic page…", "proxy login refused…", "the engine stopped while this job ran…", "invalid proxy…", "invalid lang", "invalid country…".

- [ ] **Step 2: Rodar e ver falhar** — `python engine/test_webui.py && node --test engine/test_ui_format.mjs`.
- [ ] **Step 3: Traduzir** os 201 tipos (mesma ordem), os textos e as datas (`toLocaleString('pt-BR', …)`).
- [ ] **Step 4: Rodar os testes** → passam.
- [ ] **Step 5: Commit** `feat: tela em português`

---

### Task 7: Verificação final

**Files:** nenhum novo.

- [ ] **Step 1: Suíte completa** — `python engine/test_engine.py`, `python engine/test_webui.py`, `python engine/test_ui_live.py`, `node --test engine/test_ui_format.mjs`, `python scripts/test_scrape.py` → sem falhas novas.
- [ ] **Step 2: Reiniciar** — `python scripts/engine.py restart` → "Engine running: http://localhost:8080".
- [ ] **Step 3: Capturas** em 375, 768 e 1440 px, com o console sem erros de CSP; conferir olhando as imagens.
- [ ] **Step 4: Uma busca real pequena** (profundidade 1, uma cidade) para confirmar que o fluxo funciona de ponta a ponta. Excluir a busca depois.
