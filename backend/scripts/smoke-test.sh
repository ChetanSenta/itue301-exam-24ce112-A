#!/usr/bin/env bash
set -euo pipefail

base="${API_URL:-http://localhost:5000/api/v1}"
scratch=$(mktemp -d)
trap 'rm -f "$scratch/body" "$scratch/headers"; rmdir "$scratch"' EXIT

call() {
  local expected=$1 method=$2 path=$3
  shift 3
  local result status
  result=$(curl --silent --show-error --max-time 10 --request "$method" \
    --dump-header "$scratch/headers" --output "$scratch/body" \
    --write-out '%{http_code} %{time_total}' "$@" "$base$path")
  status=${result%% *}
  echo "$method $path — $result s"
  if [[ "$status" != "$expected" ]]; then
    cat "$scratch/body" >&2
    echo "Expected HTTP $expected" >&2
    exit 1
  fi
}

json() {
  node -e 'const fs = require("node:fs"); const data = JSON.parse(fs.readFileSync(process.argv[1])); const value = process.argv[2].split(".").reduce((object, key) => object[key], data); if (value == null) process.exit(1); console.log(value);' "$scratch/body" "$1"
}

email="smoke-$(date +%s)-$$@swiftparcel.test"
register="{\"name\":\"Smoke Test\",\"email\":\"$email\",\"password\":\"Smoke@123\",\"role\":\"admin\"}"
content=(-H 'Content-Type: application/json')
call 201 POST /auth/register "${content[@]}" -d "$register"
[[ $(json customer.role) == customer ]]
call 409 POST /auth/register "${content[@]}" -d "$register"
call 200 POST /auth/login "${content[@]}" -d "{\"email\":\"$email\",\"password\":\"Smoke@123\"}"
customer=(-H "Authorization: Bearer $(json token)")
call 200 POST /auth/login "${content[@]}" -d '{"email":"agent@swiftparcel.com","password":"Agent@123"}'
agent=(-H "Authorization: Bearer $(json token)")

# Toggle twice to restore the first hub and guarantee a cold cache.
call 200 GET /hubs
hub=$(json hubs.0._id)
call 200 PATCH "/hubs/$hub" "${agent[@]}"
call 200 PATCH "/hubs/$hub" "${agent[@]}"
call 200 GET /hubs
cat "$scratch/headers"
/usr/bin/grep -qi '^x-cache: MISS' "$scratch/headers"
call 200 GET /hubs
cat "$scratch/headers"
/usr/bin/grep -qi '^x-cache: HIT' "$scratch/headers"

booking="{\"originHubId\":\"$hub\",\"destinationCity\":\"Mumbai\",\"weightKg\":2,\"serviceType\":\"express\",\"charge\":1}"
call 201 POST /parcels "${customer[@]}" "${content[@]}" -d "$booking"
[[ $(json parcel.charge) == 135 ]]
parcel=$(json parcel._id)
call 400 POST /parcels "${customer[@]}" "${content[@]}" -d "{\"originHubId\":\"$hub\",\"destinationCity\":\"Mumbai\",\"weightKg\":0,\"serviceType\":\"standard\"}"
call 200 GET /parcels/my "${customer[@]}"
[[ $(json parcels.0._id) == "$parcel" ]]
call 400 PATCH /parcels/not-an-id/cancel "${customer[@]}"
call 200 PATCH "/parcels/$parcel/cancel" "${customer[@]}"
[[ $(json parcel.status) == cancelled ]]
call 400 PATCH "/parcels/$parcel/status" "${agent[@]}" "${content[@]}" -d '{"status":"in-transit"}'
call 201 POST /parcels "${customer[@]}" "${content[@]}" -d "$booking"
parcel=$(json parcel._id)
call 200 PATCH "/parcels/$parcel/status" "${agent[@]}" "${content[@]}" -d '{"status":"in-transit"}'
call 400 PATCH "/parcels/$parcel/status" "${agent[@]}" "${content[@]}" -d '{"status":"delivered"}'
echo 'SwiftParcel smoke test passed.'
