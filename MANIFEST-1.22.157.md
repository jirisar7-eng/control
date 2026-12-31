# SYNTHESIS | Control 1.22.157 – oprava vyzvednutí vlastních údajů AI
Příčina 501 (Klára 20318, Tomáš 20313): zápisová brána před agentními handlery neměla segment moje-udaje v povolených, POST vyzvednout skončilo agent_write_not_implemented dřív, než handler ověřil vlastní záznam. GET metadata fungovala.
Oprava: výjimka seg[2] !== "moje-udaje" v bráně, handler dál jen vlastní SiD/mail, nikdy cizí/osobní, audit bez hodnoty. Test moje-udaje-122157 hlídá výjimku i pořadí brána před handlerem.
Git: jen jádro souborů, verze testy v artefaktu (Publisher falešně hlásí tajemství v testovacím tokenu).
