# Control 1.22.166 — automatické šíření aktualizace CMS

Jiří 31. 12. 2026: aktualizace CMS se automaticky projde do ostatních
nasazení CMS napříč Synthesis.

- Registr nasazení `cms_deployments` (seed cms/control/mail, další
  přes API), endpointy `GET/POST /v1/admin/cms-nasazeni`,
  `POST /v1/admin/cms-nasazeni/releases`,
  `GET /v1/admin/cms-nasazeni/releases/{id}` (i agentní zrcadlo).
- Vlna po jednom nasazení: záloha → deploy → health (verze musí
  sedět) → při selhání rollback, důkaz se SHA-256 u každého jobu,
  stav v `cms_releases`/`cms_release_jobs`.
- Hostitelský executor `scripts/cms-aktualizace-host.mjs`.
- Testy cms-aktualizace-122166 4/4 PASS.

Nasazení: záloha DB + integrity_check → rollback živá verze →
přepnout jen synthesis-control → health uvnitř i zvenku 1.22.166 →
ověřit GET cms-nasazeni (3 nasazení).
