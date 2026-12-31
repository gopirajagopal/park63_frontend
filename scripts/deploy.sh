#!/usr/bin/env bash
# Builds the site, puts it online on Firebase and checks the result.
# Usage: ./scripts/deploy.sh PROJECT_ID
# Made for Google Cloud Shell, where you are already signed in to Google.
set -euo pipefail
cd "$(dirname "$0")/.."

PROJECT="${1:-}"
if [[ ! "$PROJECT" =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ ]]; then
  echo "Usage: ./scripts/deploy.sh PROJECT_ID   (find the ID in Firebase, under Project settings)"
  exit 1
fi

say() { printf '\n== %s\n' "$*"; }
stop() { printf '\nSTOPPED: %s\n' "$*"; exit 1; }

command -v gcloud >/dev/null || stop "Please run this in Google Cloud Shell (https://shell.cloud.google.com)."
node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=12)?0:1)' \
  || stop "Node.js 22.12 or newer is needed. In Cloud Shell run: nvm install 24   and try again."
if command -v firebase >/dev/null; then FB=(firebase); else FB=(npx -y firebase-tools@16.0.1); fi

FIRESTORE="https://firestore.googleapis.com/v1/projects/$PROJECT/databases/(default)"
SITE="https://$PROJECT.web.app"
owner() { # calls a Google API as the signed-in project owner
  curl -sS -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "x-goog-user-project: $PROJECT" \
    -H "Content-Type: application/json" "$@"
}
field() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(process.argv[1].split(".").reduce((o,k)=>o?.[k],JSON.parse(s))??"")}catch{console.log("")}})' "$1"; }

say "Checking the Firebase project"
DB="$(owner "$FIRESTORE")"
[[ "$(field type <<<"$DB")" == "FIRESTORE_NATIVE" ]] || {
  field error.message <<<"$DB"
  stop "No Firestore database found in '$PROJECT'. Check the project ID, and create the database first (docs/SETUP.md, step 2)."
}
echo "Database location: $(field locationId <<<"$DB")"
IDP="$(owner "https://identitytoolkit.googleapis.com/admin/v2/projects/$PROJECT/defaultSupportedIdpConfigs/google.com")"
[[ "$(field enabled <<<"$IDP")" == "true" ]] || {
  field error.message <<<"$IDP"
  stop "Google sign-in is not switched on in '$PROJECT' (docs/SETUP.md, step 3)."
}
echo "Google sign-in: on"
APPS="$("${FB[@]}" apps:list WEB --project "$PROJECT" --json)"
if [[ -z "$(field result.0.appId <<<"$APPS")" ]]; then
  "${FB[@]}" apps:create WEB "Park63 website" --project "$PROJECT"
fi

say "Building the site"
npm ci --no-audit --no-fund
npm run lint
npm run build

say "Putting it online"
"${FB[@]}" deploy --only firestore,hosting --project "$PROJECT"

say "First admin"
if [[ -z "$(owner "$FIRESTORE/documents/admins?pageSize=1" | field documents.0.name)" ]]; then
  ME="$(gcloud config get-value account 2>/dev/null || true)"
  read -rp "Google email of the first admin [$ME]: " EMAIL
  EMAIL="$(tr '[:upper:]' '[:lower:]' <<<"${EMAIL:-$ME}")"
  [[ "$EMAIL" =~ ^[^@\ /]+@[^@\ /]+\.[^@\ /]+$ ]] || stop "'$EMAIL' is not an email address."
  RES="$(owner -X PATCH "$FIRESTORE/documents/admins/$EMAIL" \
    -d "{\"fields\":{\"added_at\":{\"timestampValue\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}}}")"
  [[ -n "$(field name <<<"$RES")" ]] || stop "Could not add the admin: $(field error.message <<<"$RES")"
  echo "Added $EMAIL"
else
  echo "An admin already exists. Add more in the site, under Settings."
fi

say "Checking the live site"
FAILED=0
check() { if [[ "$2" == "$3" ]]; then echo "OK    $1"; else echo "FAIL  $1 (expected $3, got $2)"; FAILED=1; fi; }
status() { curl -sS -o /dev/null -w '%{http_code}' "$@"; }

check "Home page opens" "$(status "$SITE/")" 200
check "Inner page opens directly" "$(status "$SITE/announcements")" 200
check "Security headers are set" "$(curl -sSI "$SITE/" | grep -ci '^content-security-policy:' || true)" 1
CONFIG="$(curl -sS "$SITE/__/firebase/init.json")"
check "Site is linked to this project" "$(field projectId <<<"$CONFIG")" "$PROJECT"
KEY="$(field apiKey <<<"$CONFIG")"
[[ -n "$KEY" ]] || { echo "FAIL  Web app settings are missing"; FAILED=1; }

QUERY='{"structuredQuery":{"from":[{"collectionId":"announcements"}],"orderBy":[{"field":{"fieldPath":"is_pinned"},"direction":"DESCENDING"},{"field":{"fieldPath":"created_at"},"direction":"DESCENDING"}],"limit":1}}'
READ=0
for _ in $(seq 30); do # a new index can take a few minutes to get ready
  READ="$(status -X POST -H 'Content-Type: application/json' -d "$QUERY" "$FIRESTORE/documents:runQuery?key=$KEY")"
  [[ "$READ" == 200 ]] && break
  echo "      waiting for the database index..."
  sleep 10
done
check "Visitors can read notices" "$READ" 200
check "Visitors cannot post notices" "$(status -X POST -H 'Content-Type: application/json' -d '{"fields":{"title":{"stringValue":"x"}}}' "$FIRESTORE/documents/announcements?key=$KEY")" 403
check "Visitors cannot see private documents" "$(status "$FIRESTORE/documents/private_documents?pageSize=1&key=$KEY")" 403
check "Visitors cannot see the admin list" "$(status "$FIRESTORE/documents/admins?pageSize=1&key=$KEY")" 403

[[ "$FAILED" == 0 ]] || stop "The site is online, but a check failed. Please send the lines above for help."
printf '\nDONE. The site is online: %s\nCommittee sign-in:        %s/admin\n' "$SITE" "$SITE"
