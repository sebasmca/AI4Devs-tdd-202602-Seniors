#!/usr/bin/env bash
set -euo pipefail

target="${1:-}"
filter="${2:-}"

if [ -z "$target" ]; then
  echo "Usage: from repo root — ./path/to/run_lti_tests.sh <backend|frontend> [jest-pattern]"
  exit 1
fi

cd "$target"

if [ -n "$filter" ]; then
  npm test -- "$filter"
else
  npm test
fi
