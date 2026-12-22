# Fronta úkolů Sofie — návod (1.20.26)

Stránka: https://control.tatovacesta.cz/fronta/ (jen přihlášený admin).
Hlavní je fronta Sofie: běží / čeká ve frontě / hotovo / zastavené
(důvod + kdo zastavil) / blokované / čeká na Jiřího (brána).
Souhrn nahoře, filtry projekt a vykonavatel, auto-obnovení 15 s,
čas poslední aktualizace dat a zastaralost. Odhad zbývající doby
je odhad s časem aktualizace; po vypršení „odhad vypršel, čeká
aktualizaci“.

## Jak se fronta krmí daty
Sofie pushuje stav přes agentní token:
POST /v1/agent/admin/queue/push (Idempotency-Key povinný),
tělo {"items":[{id,position,priority,project,chat,title,status,
author,executor,startedAt,estimateMinutes,estimateUpdatedAt,
detail,gate,stoppedReason,stoppedBy,doneAt,evidence,source,
sourceUrl,sourceRef}]}. Stavy: ceka|bezi|hotovo|blokovano|zastaveno.
Vykonavatel: Sofie|Kontrolor Karel|Blesk Bára|Jiří. Autor: Jiří|Sofie.
Zdroje: checklist (živý checklist markdown), notion (projektový
checklist v Notionu, sourceUrl = URL knihy, sourceRef = sekce,
v UI „Otevřít v Notionu“), fronta (ruční zadání na /fronta).

Skript z živého checklistu:
node scripts/fronta-z-checklistu.mjs <checklist.md> [--push]
Bez --push vypíše payload, s --push pošle přes konektor Controlu.
Notion položky Sofie přidává do payloadu sama při čtení
projektových checklistů z Notionu.

## Změny od Jiřího
Admin na /fronta mění prioritu (↑ Dřív / ↓ Později nebo číslo
u nového úkolu) a zadává nové úkoly (autor Jiří). Priorita od
admina je zamčená: push Sofie ji nepřepíše, je vidět, kdo a kdy
ji nastavil. Sofie změny čte GET /v1/agent/admin/queue a při
další synchronizaci je promítne do živého checklistu i do
Notionu ověřeně zpětným čtením. Nic se nemaže: položka chybějící
v pushi v Controlu zůstává.

Žádná tajemství ani osobní data do dat fronty. Audit zápisů bez
obsahu (task_queue_pushed/created/priority).

## Akce „Vykonat hned“ (1.20.29, Jiří 22. 12. 2026 10:55)

Admin u položky klikne „Vykonat hned“ — akce se uloží do
databáze (`task_queue_actions`: kdo, kdy, položka, stav
`ceka`/`prevzata`/`hotovo`), položka jde na vrchol fronty
(priorita 1, zámek admina) a UI ukazuje „Vykonat hned —
čeká na Sofii“ / „Sofie převzala“. Vytvořit akci smí jen
přihlášený neomezený administrátor; agentní token dostane 403.

Sofie přes agentní token (mutace s `Idempotency-Key`):

- `GET /v1/agent/admin/queue/actions?status=ceka` — čekající akce
- `POST /v1/agent/admin/queue/actions/{id}/take` — převzetí
- `POST /v1/agent/admin/queue/actions/{id}/done` — dokončení

Audit bez obsahu úkolu (`task_queue_execute_now`,
`task_queue_action_taken`, `task_queue_action_done`).
