#!/usr/bin/env bash
# Pushes a results folder to its own branch (replacing what was there), so the
# screenshots can be fetched with git.
set -eu
DIR="$1"
BRANCH="$2"
[ -d "$DIR" ] || { echo "no results in $DIR"; exit 0; }
TMP="$(mktemp -d)"
cp -r "$DIR"/. "$TMP"/
cd "$TMP"
git init -q -b "$BRANCH"
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
echo "From ${GITHUB_SHA:-local} (run ${GITHUB_RUN_ID:-local})" > SOURCE.txt
git add -A
git commit -qm "E2E results for ${GITHUB_SHA:-local} [skip ci]"
git push -qf "https://x-access-token:${GITHUB_TOKEN}@github.com/${GITHUB_REPOSITORY}.git" "$BRANCH:$BRANCH"
