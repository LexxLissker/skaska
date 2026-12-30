#!/usr/bin/env bash
# Локальная альтернатива ручному запуску в GitHub Actions, без неявного git push.
set -euo pipefail
operation=${1:-plan}
[[ "$operation" == plan || "$operation" == deploy ]] || exit 64
: "${DEPLOY_HOST:?укажи DEPLOY_HOST=deploy@сервер}"
: "${DEPLOY_IDENTITY:?укажи путь к ограниченному ключу для публикации}"
[[ "$DEPLOY_HOST" =~ ^deploy@[A-Za-z0-9.-]+$ ]]
[[ "$(git symbolic-ref --short HEAD)" == main ]] || { echo 'Нужна ветка main'; exit 1; }
git diff --quiet HEAD -- || { echo 'Есть несохранённые изменения'; exit 1; }
sha=$(git rev-parse HEAD)
[[ "$(git ls-remote --exit-code origin refs/heads/main | cut -f1)" == "$sha" ]] ||
    { echo 'Локальная версия не совпадает с main на GitHub'; exit 1; }
ssh -T -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
    -o ConnectTimeout=15 -i "$DEPLOY_IDENTITY" "$DEPLOY_HOST" "$operation $sha" |
    tee /dev/stderr | grep -Fx "SKASKA_OK $operation $sha" >/dev/null
