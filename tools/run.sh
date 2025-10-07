#!/usr/bin/env bash
set -euo pipefail

# tools/run.sh
# Ensures environment is prepared, then executes the main application if defined.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# Ensure env/deps
bash "${ROOT_DIR}/tools/install.sh" >/dev/null 2>&1 || {
  echo "Run: environment setup failed" >&2
  exit 1
}

# Source PATH helper if present
if [[ -f "${ROOT_DIR}/tools/.env.path" ]]; then
  # shellcheck disable=SC1091
  source "${ROOT_DIR}/tools/.env.path"
fi

# Decide how to run the project.
if [[ -f package.json ]]; then
  # Prefer pnpm if available, else npm
  if command -v pnpm >/dev/null 2>&1; then
    if pnpm -w run -s start >/dev/null 2>&1; then
      exec pnpm -w run start
    fi
  fi
  if command -v npm >/dev/null 2>&1; then
    if npm run -s start >/dev/null 2>&1; then
      exec npm run start
    fi
  fi
fi

echo "No runnable start script found. Define a 'start' script in package.json or provide an app entry." >&2
exit 1

