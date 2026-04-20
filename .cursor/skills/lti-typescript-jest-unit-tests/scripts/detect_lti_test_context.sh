#!/usr/bin/env bash
set -euo pipefail

root="${1:-.}"

echo "== LTI test context =="
for app in backend frontend; do
  if [ -d "$root/$app" ]; then
    echo "[${app}] found"
    [ -f "$root/$app/package.json" ] && echo "  - package.json"
    [ -f "$root/$app/tsconfig.json" ] && echo "  - tsconfig.json"
    if ls "$root/$app"/jest.config.* >/dev/null 2>&1; then
      echo "  - jest.config.*"
    fi
    if [ -d "$root/$app/src" ]; then
      find "$root/$app/src" -type f \( -name "*.test.ts" -o -name "*.tests.ts" -o -name "*.test.tsx" -o -name "*.tests.tsx" \) 2>/dev/null | head -20 || true
    fi
  fi
done
