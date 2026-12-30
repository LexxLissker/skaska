#!/usr/bin/env bash
# Exercise the real guard and Git transitions in a throwaway repository. No SSH/Docker/network.
set -euo pipefail
if [[ ${1:-} == --fixture ]]; then
    git_bin=$(command -v git)
    git_path=$PATH
    id() { echo deploy; }
    cd() { [[ "$1" == /opt/zamorozka ]]; }
    flock() { :; }
    mkdir() { [[ "$2" == /home/deploy/skaska-backups ]]; }
    mktemp() { command mktemp -d ./snapshot-XXXXXX; }
    git() {
        local PATH=$git_path
        case "$1" in
            remote) echo 'https://github.com/LexxLissker/skaska.git'; return ;;
            fetch)
                [[ "$4" == origin ]] && return 0
                [[ "$4" == . ]] || return 1
                ;;
            ls-remote) "$git_bin" rev-parse origin/main; return ;;
        esac
        "$git_bin" "$@"
    }
    docker() {
        echo "$*" >> calls
        case "$*" in
            *'ps --services'*) printf '%s\n' db web api caddy worker ;;
            *'pg_dump '*) echo dump ;;
            *'pg_restore '*) grep -q dump ;;
            *'tar -czf '*) command tar -czf - .env ;;
            *'build api web'*) [[ ${FAIL_BUILD:-0} == 0 ]] ;;
            *' up '*) [[ "$*" == *'--no-deps --wait --wait-timeout 180 api worker web' ]] ;;
        esac
    }
    curl() { echo "${CODE:-200}"; }
    source "$2"
    exit 0
fi

here=$(cd "$(dirname "$0")" && pwd)
script=$here/skaska-actions-deploy
bash -n "$script"
tmp=$(mktemp -d)
cd "$tmp"
git init -q -b codex/frontend-review
git config user.name test
git config user.email test@example.invalid
git commit -qm initial --allow-empty
old=$(git rev-parse HEAD)
git branch main
git switch -q -c fixture
git commit -qm candidate --allow-empty
sha=$(git rev-parse HEAD)
git update-ref refs/remotes/origin/main "$sha"
git switch -q codex/frontend-review
touch .env

request() {
    SSH_ORIGINAL_COMMAND="$1" bash "$here/test-release.sh" --fixture "$script"
}
reject() {
    if request "$1" > result 2>&1; then
        echo 'Expected refusal' >&2
        exit 1
    fi
    ! grep -q SKASKA_OK result || exit 1
}
[[ "$(request check)" == SKASKA_SSH_OK ]]
reject ''
reject 'anything'
reject "deploy $sha extra"
reject "deploy $old"
request "plan $sha" | grep -Fxq "SKASKA_OK plan $sha"
[[ "$(git rev-parse HEAD)" == "$old" ]]
if grep -Eq 'build| up |pg_dump' calls; then exit 1; fi
git add .env
reject "deploy $sha"
git restore --staged .env
FAIL_BUILD=1 reject "deploy $sha"
if grep -q ' up ' calls; then exit 1; fi
CODE=503 reject "deploy $sha"
request "deploy $sha" | grep -Fxq "SKASKA_OK deploy $sha"
[[ "$(git symbolic-ref --short HEAD)" == main && "$(git rev-parse HEAD)" == "$sha" ]]
grep -q ' up ' calls
echo 'Release tests passed'
