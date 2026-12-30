# SYNTHESIS | Control 1.22.151 – AI účty SiD snadno

Jiří 30. 12. 2026 22:37 P10, priorita Tomáš čerstvé údaje v trezoru.

- Okamžitý reset hesla všech účtů SiD přes agentní endpoint
  POST /v1/agent/ai-ucty/reset-hesla, jen Sofie, RBAC, audit,
  nové heslo jen do trezoru, session zneplatněné.
- Vytvoření AI uživatele POST /v1/agent/ai-ucty jedním krokem:
  SiD účet napříč Synthesis, API klíč podle RBAC, e-mail,
  heslo SiD i mailu a API klíč jen do trezoru Controlu.
- Fyzické ovládání v Lidé a AI, admin zrcadlo, registr
  CTRL-UI-7063 až 7065, OpenAPI, helper 1.9.27.
- Mailcow synchronizace jen s API konfigurací, jinak
  mailSync pending pravdivě; hodnoty nikdy do chatu/logů.
