# Como contribuir

- **Encontrou um problema?** Abra uma issue com o comando exato e o erro completo.
- **Pull requests pequenos**, uma mudança por vez. Antes de abrir, rode `python3 engine/test_engine.py`,
  `python3 engine/test_webui.py`, `python3 engine/test_export.py`, `python3 engine/test_ui_live.py`, `node --test engine/test_ui_format.mjs`
  e `python3 scripts/test_scrape.py`.
- **Só biblioteca padrão** no motor e nos scripts; não adicione dependências do pip.
- **Visual:** siga o [DESIGN.md](DESIGN.md).
- **Nunca envie resultados de buscas**: eles contêm dados pessoais.

## Licença das contribuições

Contribuições neste repositório são licenciadas sob a [AGPL-3.0](LICENSE).
