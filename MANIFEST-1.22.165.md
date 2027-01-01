# Control 1.22.165 — detailní dotazník dobrovolníka

Základ: 1.22.164 (systémové maily; živě 31. 12. 21:23 ještě 1.22.162, vlny 163+164 před touto).
Nasazovat až po 1.22.164, jedna vlna: záloha DB + integrity_check, rollback živá verze, přepnout jen synthesis-control, health uvnitř i zvenku 1.22.165.

## Co je nového
- Registrace dobrovolníka rozšířená detailním dotazníkem napříč Synthesis: projekty (mix víc najednou), zájem, dovednosti, zkušenosti, motivace, hodiny týdně, dny a část dne, začátek, délka, zařízení, jazyky, místo, telefon, kontakt, 18+.
- Tematické otázky podle vybraného projektu (13 projektů: Táta, Sam, Matematika, Minihry, Čtení, Kalendář, Piktos, První pomoc, Chat, CMS, Technika, Obsah, Obecně) — sekce se ukáže po výběru projektu.
- Odpovědi se zapisují rovnou k osobě/ID (`control_volunteers.questionnaire_json`), jeden profil osoby napříč Synthesis; opakovaná registrace aktualizuje dotazník u existující osoby, nevzniká duplicita. Sjednocený profil (`agent-users`) nese shrnutí: projekty, dovednosti, hodiny.
- Podle dotazníku základní práva: při schválení RBAC role dobrovolnik-cteni, při moderaci/podpoře dobrovolnik-podpora, licence na mix vybraných projektů (mapa na product_id, filtr přes getProduct). Správce může přepsat `projectIds`/`rbacRole` v approve.
- Zobrazení správci v sekci Registrace dobrovolníků (shrnutí dotazníku), endpoint `GET volunteer-registrations/questionnaire-catalog`, e-mail přijetí obsahuje shrnutí dotazníku.
- Validace: allowlist projektů/dovedností/dnů/časů/tematických zájmů, délky textů, hodiny 0–60.

## Testy
- Nový `test/dotaznik-122165.test.mjs` 4/4 PASS (katalog, validace, osoba/profil, RBAC mix).
- Cíleně s dobrovolnik-122163 a systemove-maily-122164: 7/7 PASS.
- Celá sada: padá na chybějícím `helper/control.py` v ořezaném zdroji (stejně jako základ 1.22.162/164), zastaralá očekávání verze posunutá na 1.22.165.

## Ověření po nasazení
- https://control.tatovacesta.cz/dobrovolnik-registrace — dotazník, tematické sekce po výběru projektu.
- Testovací registrace s mixem projektů → záznam u osoby, shrnutí v adminu i e-mailu, schválení vydá licenci na mix projektů s RBAC rolí.

## Oprava resend-decision-mail (31. 12. 2026)
- Kritická vada: `POST volunteer-registrations/{id}/resend-decision-mail` padal do větve `revoke-licence` (holé `else`) a odvolával licenci (status revoked, tokeny zneplatněné) místo jen znovu poslat e-mail. Opraveno: revoke jen pro `revoke-licence`, resend stav ani licenci nemění; bez rozhodnutí (pending/revoked) vrací 409 `decision_not_made`.
- Nový funkční test `test/resend-decision-mail-122165.test.mjs`: schválený dobrovolník po resend dál approved + licence active + token nezneplatněný, pending 409 a dál pending, revoke dál funguje. Cíleně 9/9 PASS (resend + dotazník + dobrovolník + systémové maily).
