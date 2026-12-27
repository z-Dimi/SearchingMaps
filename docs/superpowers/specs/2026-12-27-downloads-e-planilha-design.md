# Sugestões marcáveis, "Baixar" e "Abrir planilha"

**Aprovado em 2026-12-27** (copiar e colar para a planilha; publicar ao final).

- Sugestões de "O quê" e "Onde": a lista fica aberta após o clique; a escolhida ganha contorno vermelho e ✓;
  clicar de novo desmarca. Os itens escolhidos abaixo do campo também mostram ✓.
- No card da busca: `Baixar` e `Abrir planilha`.
- `Baixar` abre um modal que sobe de baixo: CSV (`;` e BOM, para Excel em português), XLSX, JSON e TXT.
  Leads limpos por padrão; caixa "incluir todas as colunas".
- `Abrir planilha` copia os dados e abre https://sheets.new; a pessoa cola com Ctrl+V na célula A1.

## Caminhos considerados
- **Copiar e colar (escolhido):** sem configuração; exige um Ctrl+V.
- **API do Google Sheets com login:** preenche sozinho, mas exige projeto no Google Cloud de cada pessoa.

## Implementação
- `engine/export.py` gera os arquivos; rota `download?export=csv|xlsx|json|txt|rows&columns=leads|all`.
- `?format=` (usado pelos scripts) não muda.
- Testes: `engine/test_export.py` e `engine/test_ui_live.py`.
