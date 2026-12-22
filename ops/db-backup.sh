#!/bin/sh
# Periodic pg_dump of the WebGIS database (compose service `db-backup`).
# Connection comes from the standard PG* variables.
#   db-backup.sh        loop forever
#   db-backup.sh once   single backup, exit status reflects success
set -u
DIR=${BACKUP_DIR:-/backups}
KEEP_DAYS=${BACKUP_KEEP_DAYS:-14}
INTERVAL=${BACKUP_INTERVAL_SECONDS:-86400}

backup() {
  stamp=$(date -u +%Y%m%dT%H%M%SZ)
  part="$DIR/.webgis-$stamp.part"
  if pg_dump -Fc -f "$part" && mv "$part" "$DIR/webgis-$stamp.dump"; then
    echo "[backup] wrote webgis-$stamp.dump"
    # Old copies are rotated out only after a new one has succeeded.
    find "$DIR" -name 'webgis-*.dump' -mtime +"$KEEP_DAYS" -exec rm -f {} \;
  else
    rm -f "$part"
    echo "[backup] FAILED at $stamp" >&2
    return 1
  fi
}

mkdir -p "$DIR"
if [ "${1:-}" = "once" ]; then backup; exit $?; fi
while true; do
  backup || true
  sleep "$INTERVAL"
done
