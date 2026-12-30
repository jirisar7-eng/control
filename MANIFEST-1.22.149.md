# SYNTHESIS | Control 1.22.149 – disk VPS z živého endpointu

Oprava nálezu z živého ověření 1.22.148 (screenshoty-po): patička
„Stav VPS“ i karta Služby a VPS ukazovaly „disk neověřen“, protože
GET /v1/admin/operations disk nenese. Nový Control teď čte
GET /v1/admin/vps (summary.diskDfPercent, živě 56,6 % df) pro štítek
disku v patičce, kartu Přehledu i pozornost na diskovou bránu
(varování 70 %, zavřená brána 85 %). Registr CTRL-UI-7061.
Testy: přítomné testy balíku včetně vlastního šablona testu.
Čistý PASS se nepředstírá, functionsComplete=false.
