#!/usr/bin/env bash
set -euo pipefail

base="${API_URL:-http://localhost:5000/api/v1}"
headers=$(mktemp)
restore_hub=false

api() {
  curl --silent --show-error --fail-with-body --max-time 10 "$@"
}

json() {
  node -e '
    const data = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
    const value = process.argv[1].split(".").reduce((object, key) => object[key], data);
    if (value == null) process.exit(1);
    console.log(value);
  ' "$1"
}

toggle() {
  api -X PATCH -H "Authorization: Bearer $token" "$base/hubs/$hub" >/dev/null
}

cleanup() {
  if [[ "$restore_hub" == true ]]; then
    toggle || echo 'Could not restore the hub. Check its operational status.' >&2
  fi
  rm -f "$headers"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

token=$(api -H 'Content-Type: application/json' \
  -d '{"email":"agent@swiftparcel.com","password":"Agent@123"}' "$base/auth/login" | json token)
hub=$(api "$base/hubs" | json hubs.0._id)

measure() {
  local expected=$1 time cache
  time=$(api --dump-header "$headers" --output /dev/null --write-out '%{time_total}' "$base/hubs") || return
  cache=$(awk 'tolower($1) == "x-cache:" { sub(/\r$/, "", $2); print $2 }' "$headers")
  # curl reports seconds. Display milliseconds to match Postman.
  local milliseconds
  milliseconds=$(awk -v seconds="$time" 'BEGIN { printf "%.3f", seconds * 1000 }')
  printf 'X-Cache: %s | time_total: %s ms\n' "${cache:-missing}" "$milliseconds" >&2
  if [[ "$cache" != "$expected" ]]; then
    echo "Expected X-Cache: $expected." >&2
    return 1
  fi
  printf '%s\n' "$time"
}

miss=()
hit=()
for sample in 1 2 3; do
  # Restore the original availability before taking the cold-cache sample.
  toggle
  restore_hub=true
  toggle
  restore_hub=false
  time=$(measure MISS)
  miss+=("$time")
done

for sample in 1 2 3; do
  time=$(measure HIT)
  hit+=("$time")
done

average_ms() {
  printf '%s\n' "$@" | awk '{ total += $1 } END { printf "%.3f", total * 1000 / NR }'
}
printf 'Average MISS: %s ms\n' "$(average_ms "${miss[@]}")"
printf 'Average HIT:  %s ms\n' "$(average_ms "${hit[@]}")"
