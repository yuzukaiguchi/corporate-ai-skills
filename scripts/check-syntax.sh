#!/usr/bin/env bash
# Check all .js files under .claude/skills/ for syntax errors using node --check
set -euo pipefail

errors=0
while IFS= read -r -d '' file; do
  if ! node --check "$file" 2>/dev/null; then
    echo "FAIL: $file"
    node --check "$file" 2>&1 || true
    errors=$((errors + 1))
  fi
done < <(find .claude/skills -name '*.js' -print0)

if [ "$errors" -gt 0 ]; then
  echo "❌ $errors file(s) with syntax errors"
  exit 1
else
  echo "✅ All .js files pass syntax check"
fi
