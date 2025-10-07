#!/usr/bin/env bash
set -euo pipefail

# tools/test.sh
# Ensures environment is prepared, then runs project tests.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# Ensure env/deps
bash "${ROOT_DIR}/tools/install.sh" >/dev/null 2>&1 || {
  echo "Test: environment setup failed" >&2
  exit 1
}

# Source PATH helper if present
if [[ -f "${ROOT_DIR}/tools/.env.path" ]]; then
  # shellcheck disable=SC1091
  source "${ROOT_DIR}/tools/.env.path"
fi

if command -v pnpm >/dev/null 2>&1; then
  exec pnpm -w test
elif command -v npm >/dev/null 2>&1; then
  exec npm test --silent
else
  echo "Neither pnpm nor npm is available to run tests" >&2
  exit 1
fi

