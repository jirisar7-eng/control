#!/bin/sh
# Nasazení SYNTHESIS | Control jedním příkazem: záloha
# předchozí instalace, kopie kódu, health kontrola a
# automatický rollback při selhání. Data a .env se drží.
set -eu
ZDE=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
CIL=${CIL:-"$ZDE/../synthesis-control-live"}
PORT=${PORT:-8787}
ZALOHY=${ZALOHY:-"$CIL/../zalohy"}
RAZITKO=$(date +%Y%m%d-%H%M%S)
mkdir -p "$CIL" "$ZALOHY"
ZALOHA="$ZALOHY/zaloha-$RAZITKO"
if [ -f "$CIL/package.json" ]; then
  echo "Zálohuji předchozí instalaci do $ZALOHA"
  mkdir -p "$ZALOHA"
  cp -a "$CIL/." "$ZALOHA/"
fi
echo "Kopíruji nový kód do $CIL (data a .env zachovávám)"
if command -v rsync >/dev/null 2>&1; then
  rsync -a --exclude data --exclude .env --exclude zalohy "$ZDE/" "$CIL/"
else
  (cd "$ZDE" && tar cf - --exclude ./data --exclude ./.env .) | (cd "$CIL" && tar xf -)
fi
mkdir -p "$CIL/data"
if [ ! -f "$CIL/.env" ]; then
  cp "$ZDE/NASAZENI/konfigurace.env.example" "$CIL/.env"
  echo "Vytvořil jsem $CIL/.env ze šablony, doplň tajemství z trezoru."
fi
cd "$CIL"
if [ -f control.pid ] && kill -0 "$(cat control.pid)" 2>/dev/null; then
  kill "$(cat control.pid)" || true
  sleep 2
fi
echo "Spouštím Control na portu $PORT"
PORT="$PORT" HOST="${HOST:-0.0.0.0}" CONTROL_DB_PATH="$CIL/data/synthesis-control.sqlite" \
  nohup node src/index.mjs > control.log 2>&1 &
echo $! > control.pid
i=0
while [ $i -lt 30 ]; do
  if node -e "fetch('http://127.0.0.1:$PORT/healthz').then(r=>r.text()).then(t=>{console.log(t);process.exit(t.includes('\"ok\":true')||t.includes('\"ok\": true')?0:1)}).catch(()=>process.exit(1))"; then
    echo "HOTOVO: Control běží, health ok, port $PORT, záloha: $ZALOHA"
    exit 0
  fi
  i=$((i+1)); sleep 1
done
echo "CHYBA: health se neozval, vracím zálohu zpět" >&2
kill "$(cat control.pid)" 2>/dev/null || true
if [ -d "$ZALOHA" ]; then
  rm -rf "$CIL"
  mkdir -p "$CIL"
  cp -a "$ZALOHA/." "$CIL/"
  echo "Rollback hotový ze zálohy $ZALOHA" >&2
fi
exit 1
