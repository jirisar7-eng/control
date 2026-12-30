# Control 1.22.146 retence záloh a image

Proč: disk VPS 88 % → 52 % úklidem 65 GB, Jiří
30. 12. 2026 20:18 a souhlas 21:03.

Co:
- `scripts/autonomni-nasazeni.mjs`: záloha jen
  původní měněné soubory docker-compose.yml +
  meta.json s předchozím image, žádná DB gzip
  každou vlnu.
- Po health OK smazat rozbalený balik/, stažený
  artefakt, starší zaloha-* mimo nejnovější cestu
  zpět a image tagy mimo aktuální/předchozí/
  rollback. Úklid i před diskovou bránou.
- Pojistka isDeletableBackupPath, zálohy s heslem
  se nikdy nemažou, RETENCE_KEEP_NEWEST=1.
- Verze 1.22.146, changelog, test retence.

Testy: nový test/retence-122146.test.mjs 3/3,
všechny přítomné testy 19/19 PASS.

Rollback: předchozí image 1.22.145 a nejnovější
záloha compose+meta; DB se nemění.

