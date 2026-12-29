#!/bin/sh
# When git or an editor replaces a file, Docker Desktop keeps showing the old one
# until its folder is listed.
while sleep 1; do
  ls -lR /app/apps/*/src /app/apps/*/app /app/packages/*/src >/dev/null 2>&1
done &

exec pnpm dev
