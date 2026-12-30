# SYNTHESIS | Control 1.22.147 – povinné potvrzení pravidel AI (P10, připravené k aktivaci)

Jiří 30. 12. 2026 21:13–21:19 klikacími dotazníky: všechny AI přes konektor; bez potvrzení tvrdý stop, jen identita a pravidla; znovu při novém připojení a nové verzi; žádná výjimka pro Sofii; lhůta 1 hodiny jen čtení a dokončení vlny; seznam kdo/kdy/verze v Controlu; nouzový přístup jen Jiří s auditem; změnu pravidel schvaluje jen Jiří, Sofie s jeho svolením; kdokoli může navrhnout změnu, tým probere a dá Jiřímu návrh ke schválení. Klára smí Git podle RBAC, CMS kolegové podle RBAC, Lojza jen nabízí úkoly, načítání pravidel verze pokaždé a celá při změně.

**Tvrdé vynucení je výchozí VYPNUTÉ** (stav prepared_waiting_owner_review). Zapne se až po Jiřího projití jednotlivých pravidel a potvrzení konečného znění. Tým se nasazením nezamkne.

- Potvrzení svázané s tokenem/identitou, publikem muse/oai, verzí pravidel 2026-12-30.6, SHA-256 otiskem kanonického seznamu pravidel, verzí prohlášení a ID připojení.
- Endpointy: GET/POST /v1/agent/pravidla-potvrzeni, GET .../seznam (Sofie/Klára), stránka /pravidla-potvrzeni/, admin seznam a přepínač (nouzové vypnutí jen Jiří s auditem).
- Po zapnutí: před potvrzením jen identita, pravidla a potvrzení; ostatní 403 s instrukcemi a auditem. Nová verze: 1h lhůta jen čtení + dokončení vlny, pak 403.
- Návrhy změn: POST/GET /v1/agent/pravidla-navrhy, diskuse, předlozit-jirimu (až po diskusi), admin rozhodnutí jen Jiří/Sofie se svolením.
- CRUD pravidel: Klára už přímo needituje, navrhuje; Sofie jen se svolením Jiřího (jiriApproval).
- Registr CTRL-UI-7051 až 7054, OpenAPI, helper 1.9.26 (pravidla-potvrzeni, pravidla-potvrdit, pravidla-potvrzeni-seznam, pravidla-navrhy, pravidla-navrh).
- Testy: 20/20 PASS přítomných testů balíku včetně obejití špatným otiskem, nového připojení, oai, změny verze a lhůty, revokace tokenu, návrhů a CRUD RBAC.

