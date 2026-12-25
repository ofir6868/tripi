#!/bin/sh
# ids.sh: which team and which key, for the steps after it. The three are names and not
# secrets, but this log is public and they belong to somebody: each comes with the run (its
# inputs) or from a repository secret, and is hidden from the log before anything prints it.
set -eu
miss=
take() { # <name for later steps> <input> <secret's name> <secret's value>
  v=$(jq -r --arg k "$2" '.inputs[$k] // empty' "$GITHUB_EVENT_PATH" | tr -d ' \t\r\n')
  [ -n "$v" ] || v=$(printf '%s' "$4" | tr -d ' \t\r\n')
  [ -n "$v" ] || { echo "::error::$2 did not come with this run, and there is no secret $3"; miss=1; return 0; }
  echo "::add-mask::$v"
  printf '%s' "$v" | grep -qE "$5" || { echo "::error::$2 does not look right"; miss=1; return 0; }
  echo "$1=$v" >> "$GITHUB_ENV"
}
take KEY_ID key_id ASC_KEY_ID "${S_KEY_ID:-}" '^[A-Z0-9]{10}$'
take ISSUER_ID issuer_id ASC_ISSUER_ID "${S_ISSUER_ID:-}" '^[0-9a-fA-F-]{36}$'
[ -n "${NO_TEAM:-}" ] || take TEAM team_id APPLE_TEAM_ID "${S_TEAM:-}" '^[A-Z0-9]{10}$'
[ -n "${P8:-}" ] || { echo '::error::The secret ASC_PRIVATE_KEY is missing'; miss=1; }
[ -z "$miss" ]
