#!/usr/bin/env bash
# Security checklist for As Told. Exit 1 on secret/BLOCK failures, high/critical audit findings, public S3, or missing headers.
set -u
cd "$(dirname "$0")/.."
fail=0
say() { printf '%s\n' "$*"; }

echo "== tracked secret files"
if git ls-files | grep -E '(^|/)\.env($|\.)' | grep -v '\.env\.example$' >/dev/null; then
  echo "FAIL: tracked .env file found"; git ls-files | grep -E '(^|/)\.env($|\.)' | grep -v '\.env\.example$'; fail=1
else
  echo "PASS: no tracked .env files (except .env.example)"
fi

echo "== secret patterns in tracked files"
if git ls-files -z | xargs -0 grep -lE 'AKIA[0-9A-Z]{16}|BEGIN (RSA |EC )?PRIVATE KEY|aws_secret_access_key\s*=' 2>/dev/null | grep -v 'scripts/security-check.sh' | grep -q .; then
  echo "FAIL: possible secret pattern found"; fail=1
else
  echo "PASS: no AWS key/private-key patterns in tracked files"
fi

echo "== .env.example has no values"
if grep -E '^[A-Z0-9_]+=.+' .env.example >/dev/null; then
  echo "FAIL: .env.example contains values"; fail=1
else
  echo "PASS: .env.example names only"
fi

echo "== sensitive paths ignored"
for p in .env.local .secrets/db_password amplify.local.json; do
  if git check-ignore -q "$p"; then echo "PASS: $p ignored"; else echo "FAIL: $p not ignored"; fail=1; fi
done

echo "== S3 bucket not public"
PAB=$(aws s3api get-public-access-block --bucket as-told-audio-381492277789 --output json 2>/dev/null)
if printf '%s' "$PAB" | grep -q '"BlockPublicAcls": true' && printf '%s' "$PAB" | grep -q '"RestrictPublicBuckets": true'; then
  echo "PASS: public access block enabled"
else
  echo "FAIL: could not verify S3 public access block"; fail=1
fi

echo "== security headers (preview + production)"
for U in "https://preview-bqg6--as-told.amplify.app" "https://as-told.amplify.app"; do
  H=$(curl -sI "$U" | tr '[:upper:]' '[:lower:]')
  ok=1
  for h in 'x-content-type-options:' 'referrer-policy:' 'x-frame-options:' 'permissions-policy:'; do
    printf '%s' "$H" | grep -q "^$h" || ok=0
  done
  if [ "$ok" = 1 ]; then echo "PASS: $U"; else echo "FAIL: missing headers on $U"; fail=1; fi
done

echo "== npm audit (production deps)"
npm audit --omit=dev --json > /tmp/opencode-audit.json 2>/dev/null || true
python3 - <<'PY'
import json, sys
try:
    d=json.load(open('/tmp/opencode-audit.json'))
    v=d.get('metadata',{}).get('vulnerabilities',{})
    print(f"audit counts: critical={v.get('critical',0)} high={v.get('high',0)} moderate={v.get('moderate',0)} low={v.get('low',0)} total={v.get('total',0)}")
    sys.exit(1 if (v.get('critical',0) or v.get('high',0)) else 0)
except FileNotFoundError:
    print("audit output missing"); sys.exit(1)
PY
[ $? -ne 0 ] && { echo "FAIL: high/critical production vulnerabilities"; fail=1; } || echo "PASS: no high/critical production vulnerabilities"

echo "== NEXT_PUBLIC secret names"
# The Amplify publishable key is public by design (RLS-guarded); exclude it explicitly.
if git ls-files -z | xargs -0 grep -lE 'NEXT_PUBLIC_[A-Z0-9_]*(SECRET|PRIVATE|TOKEN)' 2>/dev/null | grep -v '.env.example' | grep -q .; then
  echo "FAIL: possible secret behind NEXT_PUBLIC_ prefix"; fail=1
elif git ls-files -z | xargs -0 grep -hE 'NEXT_PUBLIC_[A-Z0-9_]*KEY' 2>/dev/null | grep -v 'PUBLISHABLE_KEY' | grep -q .; then
  echo "FAIL: possible secret behind NEXT_PUBLIC_ prefix"; fail=1
else
  echo "PASS: no NEXT_PUBLIC_ secrets"
fi

if [ "$fail" = 1 ]; then echo "SECURITY CHECK: FAILED"; exit 1; fi
echo "SECURITY CHECK: PASS"
