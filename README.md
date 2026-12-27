# SearchingMaps

<p align="center">
  <img src="assets/banner.svg" alt="SearchingMaps: listas de empresas do Google Maps, direto do seu computador" width="100%">
</p>

<p align="center">
  <a href="LICENSE"><img alt="Licença AGPL-3.0" src="https://img.shields.io/badge/licen%C3%A7a-AGPL--3.0-D4232D?style=flat-square"></a>
  <img alt="Roda 100% local" src="https://img.shields.io/badge/roda-100%25%20local-1E1E22?style=flat-square">
  <img alt="Sem chaves de API" src="https://img.shields.io/badge/chaves%20de%20API-nenhuma-1E1E22?style=flat-square">
  <img alt="Python 3.9+" src="https://img.shields.io/badge/python-3.9%2B-1E1E22?style=flat-square&logo=python&logoColor=white">
  <img alt="Windows, macOS e Linux" src="https://img.shields.io/badge/Windows%20%7C%20macOS%20%7C%20Linux-suportados-1E1E22?style=flat-square">
</p>

<p align="center">
  <a href="#como-clonar-e-rodar"><b>Como clonar e rodar</b></a> ·
  <a href="#como-usar"><b>Como usar</b></a> ·
  <a href="#linha-de-comando"><b>Linha de comando</b></a> ·
  <a href="#configuração"><b>Configuração</b></a> ·
  <a href="#problemas-comuns"><b>Problemas comuns</b></a> ·
  <a href="#licença"><b>Licença</b></a> ·
  <a href="#créditos"><b>Créditos</b></a>
</p>

Escolha **o que** procurar e **onde**, e baixe uma lista com nome, telefone, site, e-mail, endereço,
avaliação e redes sociais das empresas do Google Maps. Tudo roda na sua máquina: sem assinatura, sem
chave de API e sem instalar pacotes Python. A interface é em português, com tema escuro.

![Tela inicial do SearchingMaps](docs/screenshots/inicio.png)

## Como clonar e rodar

### 1. Instale o que precisa (uma vez só)

| Programa | Para quê | Onde baixar | Conferir no terminal |
|---|---|---|---|
| **git** | clonar o projeto | https://git-scm.com/downloads | `git --version` |
| **Python 3.9+** | rodar o servidor | https://www.python.org/downloads (no Windows, marque **Add python.exe to PATH**) | `py --version` no Windows, `python3 --version` nos demais |
| **Google Chrome** | fazer as buscas (Edge, Brave ou Chromium também servem) | https://www.google.com/chrome | |

Sem nenhum desses navegadores, o primeiro `start` baixa um Chrome de teste (cerca de 100 MB).

### 2. Clone o repositório

```bash
git clone https://github.com/z-Dimi/SearchingMaps.git
cd SearchingMaps
```

Sem git? Na página do GitHub, clique em **Code → Download ZIP**, extraia e abra o terminal dentro da pasta.

### 3. Ligue o servidor

**Windows (PowerShell)**

```powershell
py scripts/engine.py start
```

**macOS e Linux**

```bash
python3 scripts/engine.py start
```

Quando aparecer `Engine running`, abra **http://localhost:8080** no navegador. Não há nada para instalar
com `pip` nem `npm`, e nenhuma chave para configurar.

### Alternativa: com Docker

Com o [Docker Desktop](https://www.docker.com/products/docker-desktop) aberto, sem instalar Python nem Chrome:

```bash
docker compose up -d
```

### Depois

| Para | Comando (use `py` no Windows) |
|---|---|
| Ver se está rodando | `python3 scripts/engine.py status` |
| Atualizar | `git pull` e depois reinicie |
| Reiniciar | `python3 scripts/engine.py restart` |
| Parar | `python3 scripts/engine.py stop` |

O servidor não liga sozinho depois de reiniciar o computador (com Docker, liga junto com o Docker).

## Como usar

1. Em **O quê**, digite algumas letras e clique no tipo de negócio (ex.: Dentistas). A opção escolhida
   fica contornada, com ✓; clique de novo para desmarcar. Dá para marcar várias em seguida.
2. Em **Onde**, faça o mesmo com a cidade. Sem digitar nada, aparecem as maiores do Brasil.
3. Marque o que coletar: **E-mails**, **Redes sociais** e, se precisar, **Renderizar sites**.
4. Clique em **Iniciar busca**. Cada cidade vira uma busca.
5. Em **Minhas buscas**, acompanhe o progresso e use **Baixar** ou **Abrir planilha**.

Passe o mouse no **?** de cada opção para saber o que ela faz.

| Estado | Significado |
|---|---|
| ⏳ Na fila | esperando a busca anterior terminar |
| ⏸️ Processando... | buscando agora |
| ✅ Concluído | terminou; os arquivos estão prontos |
| ❌ Erro | falhou; o motivo aparece no card |

![Buscas com o número de lugares e as ações](docs/screenshots/tela.png)

### Baixar

| Formato | O que sai |
|---|---|
| **CSV** | separado por `;` e com acentos corretos, pronto para o Excel em português |
| **XLSX** | planilha com cabeçalho fixo e filtro |
| **JSON** | os mesmos dados para programas |
| **TXT** | uma ficha legível por empresa |

Por padrão vêm os leads: nome, telefone, e-mails, site, categoria, endereço, nota, número de avaliações e
redes sociais. Marque **Incluir todas as colunas** para horários, coordenadas, fotos e o restante.

### Abrir no Google Planilhas

Clique em **Abrir planilha** e depois em **Copiar e abrir planilha**. Os dados são copiados e abre o
[sheets.new](https://sheets.new); na planilha, clique em **A1** e aperte **Ctrl+V** (no Mac, ⌘+V).
O sheets.new não aceita dados pelo endereço, por isso o colar é manual. Nada é enviado por login ou chave.

### Configurações avançadas

![Modal de configurações avançadas](docs/screenshots/modal.png)

| Aba | Opções |
|---|---|
| **Localização** | zoom do mapa, idioma (padrão `pt`) e país |
| **Avançado** | profundidade (cada nível traz cerca de 20 lugares), tempo limite, avaliações por lugar e verificação de domínio dos e-mails |
| **Proxies** | um por linha, `http://`, `https://` ou `socks5://` |

A tela também funciona no celular:

<img src="docs/screenshots/celular.png" alt="Tela do SearchingMaps no celular" width="260">

## Linha de comando

```bash
# cidade pelo nome
python3 scripts/scrape.py "dentistas em Curitiba" --city "Curitiba, PR" --lang pt --country br

# mais de 120 resultados: divide a cidade em uma grade 3 x 3
python3 scripts/scrape.py "padarias em Recife" --city "Recife, PE" --grid 3 --lang pt --country br

# várias palavras-chave de um arquivo, uma por linha
python3 scripts/scrape.py --keywords-file minhas-buscas.txt --city "São Paulo, SP" --lang pt --country br
```

| Opção | Efeito |
|---|---|
| `--depth N` | quantos lotes de cerca de 20 lugares carregar |
| `--no-email` | não visita os sites atrás de e-mails (bem mais rápido) |
| `--no-socials` | não procura redes sociais |
| `--reviews N` | lê até 5 avaliações por lugar |
| `--min-rating X`, `--min-reviews N` | filtra por nota e quantidade de avaliações |
| `--no-website`, `--has-phone`, `--has-email` | filtra quem não tem site, tem telefone ou tem e-mail |
| `--exclude ARQUIVO` | ignora empresas de um resultado anterior |
| `--full`, `--json` | todas as colunas, ou saída em JSON |

A lista completa está em `python3 scripts/scrape.py --help`.

## Usar com o Claude Code

Abra a pasta no [Claude Code](https://claude.com/claude-code) e peça em português, por exemplo:
*"busque academias em Fortaleza"*. O projeto traz a skill e os comandos `/scrape`, `/scrape-batch`,
`/scrape-setup` e `/scrape-jobs`.

## API

Com o servidor ligado, a documentação fica em http://localhost:8080/api/docs.

```bash
curl -X POST http://localhost:8080/api/v1/jobs -H "Content-Type: application/json" \
  -d '{"name":"teste","keywords":["cafeterias em Curitiba"],"lang":"pt","max_time":300,"depth":1}'
curl http://localhost:8080/api/v1/jobs
```

## Configuração

Opcional. Copie `.env.example` para `.env` e altere só o que precisar.

| Variável | Para quê | Padrão |
|---|---|---|
| `SCRAPER_PORT` | porta do servidor | `8080` |
| `SCRAPER_API_KEY` | exige a chave no cabeçalho `X-API-Key` (a tela pede a chave em um modal) | vazio |
| `SCRAPER_HEADLESS` | `0` abre o Chrome como janela fora da tela | ligado |
| `SCRAPER_NO_UPDATE_CHECK` | `1` desliga o aviso de versão nova no `status` | desligado |

A opção **Renderizar sites** precisa do Playwright:

```bash
python3 -m venv .engine/playwright-venv
# Windows: .engine\playwright-venv\Scripts\Activate.ps1
source .engine/playwright-venv/bin/activate
python -m pip install -r requirements-browser.txt
python scripts/engine.py restart
```

## Problemas comuns

| Sintoma | Solução |
|---|---|
| A página não abre | O servidor não está ligado: rode `engine.py start`. |
| `Port 8080 is in use` | Defina `SCRAPER_PORT=8081` no `.env` e inicie de novo. |
| `python3` não é reconhecido no Windows | Use `py`. |
| Busca falhou por "tráfego incomum" | O Google limitou seu IP. Espere ou use proxies. |
| Parou no tempo limite | Aumente o **Tempo limite** ou reduza a **Profundidade**. |
| Arquivo vazio | Tente um tipo de negócio mais amplo ou confira a cidade. |

Mais detalhes, em inglês, no [SETUP.md](SETUP.md).

## Estrutura do projeto

```
engine/            motor (Python, só biblioteca padrão) e API
engine/webui.py    monta a página e entrega os arquivos da interface
engine/export.py   gera CSV, XLSX, JSON, TXT e as linhas para a planilha
engine/ui/         interface: index.html, css/, js/ (com js/components/) e fontes
engine/presets/    tipos de negócio (inglês e português) e cidades
scripts/           ligar o servidor, buscar pelo terminal, filtrar resultados
.claude/           skill e comandos do Claude Code
DESIGN.md          design system: cores, tipografia, espaços e componentes
```

O visual segue o [DESIGN.md](DESIGN.md), no [formato aberto do Google](https://github.com/google-labs-code/design.md)
(cópia da especificação em [docs/design/](docs/design/design-md-spec.md)). Fonte
[Inter](https://rsms.me/inter/), sob a licença SIL OFL.

## Testes

```bash
python3 engine/test_engine.py       # motor e API (sem rede)
python3 engine/test_webui.py        # arquivos da interface
python3 engine/test_export.py       # arquivos para baixar
python3 engine/test_ui_live.py      # interface em um Chrome real
node --test engine/test_ui_format.mjs
python3 scripts/test_scrape.py      # linha de comando
```

## Uso responsável

- Coletar dados do Google Maps **contraria os Termos de Serviço do Google**. Buscas grandes podem
  limitar seu IP por minutos ou horas.
- Telefones e e-mails podem ser **dados pessoais**. No Brasil, siga a **LGPD**: tenha uma base legal,
  identifique-se e atenda pedidos de exclusão.
- Não use para spam nem para monitorar pessoas.
- O servidor é para uso local. Não o exponha na internet.

## Licença

[AGPL-3.0](LICENSE). Você pode usar, modificar e hospedar. Se deixar outras pessoas usarem sua versão,
inclusive pela internet, precisa disponibilizar o código-fonte completo sob a mesma licença.
A [licença comercial](COMMERCIAL.md) é oferecida pelo autor original.

O nome Google Maps pertence ao Google. Este projeto não é afiliado ao Google.

## Créditos

Este projeto foi **refeito a partir do
[Google Maps Scraper Kit](https://github.com/Mahanaicoach/google-maps-scraper-kit)**, de Mahan
([@Mahanaicoach](https://github.com/Mahanaicoach)). Todo o crédito pelo motor de busca, pela API, pelos
scripts e pela skill é dele.

| Veio do projeto original | Refizemos aqui (dezembro de 2026) |
|---|---|
| Motor de busca com Chrome headless e API | Interface nova em português, separada em componentes |
| Scripts de linha de comando e filtros | Tema escuro, fonte Inter, modais e design system |
| Skill e comandos do Claude Code | Sugestões marcáveis e ajuda nas opções |
| Lista de cidades e de tipos de negócio | Tipos em português e cidades do Brasil |
| Exportação em CSV e JSON | Baixar em XLSX e TXT e abrir no Google Planilhas |

Créditos de terceiros do projeto original (incluindo gosom/google-maps-scraper, GeoNames e Chrome for
Testing) estão em [CREDITS.md](CREDITS.md). Fonte [Inter](https://rsms.me/inter/), de Rasmus Andersson
(SIL OFL). Formato [DESIGN.md](https://github.com/google-labs-code/design.md), do Google (Apache 2.0).
