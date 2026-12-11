#!/bin/sh
# Backs up the database and uploaded images, copies them to RCLONE_REMOTE, and keeps 14 days locally.
# Cron, daily at 02:00:  0 2 * * * /path/to/rwikistat/deploy/backup.sh >> /var/log/rwikistat-backup.log 2>&1
set -eu
# Dumps hold every account, so only the owner may read them. Use an rclone crypt remote to encrypt them off the server.
umask 077
cd "$(dirname "$0")"
. ./.env
compose="docker compose -f compose.prod.yaml --env-file .env"
stamp=$(date +%Y-%m-%d)
mkdir -p backups

$compose exec -T db pg_dump -U rwikistat --clean --if-exists rwikistat | gzip > "backups/db-$stamp.sql.gz"
$compose exec -T api tar czf - -C /app uploads > "backups/uploads-$stamp.tar.gz"

rclone copy backups "$RCLONE_REMOTE"
find backups -name '*.gz' -mtime +14 -delete
echo "$(date -Iseconds) backup ok"
