#!/usr/bin/env bash
set -euo pipefail

base="${API_URL:-http://localhost:5000/api/v1}"

api() {
  curl --silent --show-error --fail-with-body --max-time 10 "$@"
}

# Fall back to Node on machines without jq.
json() {
  if command -v jq >/dev/null 2>&1; then
    jq -er ".$1"
    return
  fi
  node -e '
    const data = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
    const value = process.argv[1].split(".").reduce((object, key) => object[key], data);
    if (value == null) process.exit(1);
    console.log(value);
  ' "$1"
}

login() {
  api -H 'Content-Type: application/json' \
    -d "{\"email\":\"$1\",\"password\":\"$2\"}" "$base/auth/login" | json token
}

customer_token=$(login cust@swiftparcel.com Cust@123)
agent_token=$(login agent@swiftparcel.com Agent@123)
customer=(-H "Authorization: Bearer $customer_token")
agent=(-H "Authorization: Bearer $agent_token")

# The fixture combinations identify partial runs without adding text to city names.
fixtures=$(cat <<'PARCELS'
Mumbai 0.8 standard booked
Pune 2.5 express in-transit
Jaipur 4 standard out-for-delivery
Delhi 6.2 express delivered
Rajkot 1.3 standard cancelled
Indore 3.6 standard booked
PARCELS
)
existing=$(api "${customer[@]}" "$base/parcels/my")
has_demo=$(node -e '
  const { parcels } = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
  const fixtures = process.argv[1].split("\n").map(row => row.split(" "));
  console.log(parcels.some(parcel => fixtures.some(([city, weight, service]) =>
    [city, city + " (SwiftParcel demo)"].includes(parcel.destinationCity) &&
    Number(weight) === parcel.weightKg && service === parcel.serviceType
  )));
' "$fixtures" <<< "$existing")
if [[ "$has_demo" == true ]]; then
  echo 'Demo bookings already exist. No parcels were added.' >&2
  exit 1
fi

hubs=$(api "$base/hubs")
hub=$(node -e '
  const { hubs } = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
  const hub = hubs.find(({ isOperational }) => isOperational);
  if (!hub) { console.error("No operational hub is available."); process.exit(1); }
  console.log(hub._id);
' <<< "$hubs")

update_status() {
  api -X PATCH "${agent[@]}" -H 'Content-Type: application/json' \
    -d "{\"status\":\"$2\"}" "$base/parcels/$1/status"
}

while read -r city weight service target; do
  parcel=$(api "${customer[@]}" -H 'Content-Type: application/json' \
    -d "{\"originHubId\":\"$hub\",\"destinationCity\":\"$city\",\"weightKg\":$weight,\"serviceType\":\"$service\"}" "$base/parcels")
  id=$(json parcel._id <<< "$parcel")

  # Advance through each permitted transition in order.
  case "$target" in
    in-transit|out-for-delivery|delivered)
      for status in in-transit out-for-delivery delivered; do
        parcel=$(update_status "$id" "$status")
        if [[ "$status" == "$target" ]]; then break; fi
      done
      ;;
    cancelled)
      parcel=$(api -X PATCH "${customer[@]}" "$base/parcels/$id/cancel")
      ;;
  esac
  printf '%s %s\n' "$(json parcel.trackingId <<< "$parcel")" "$(json parcel.status <<< "$parcel")"
done <<< "$fixtures"
