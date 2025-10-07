#!/usr/bin/env bash
set -euo pipefail

# tools/lint.sh
# Ensures env/deps, runs lint, and outputs ONLY JSON to stdout.
# Exit 0 if no syntax errors/critical issues; non-zero otherwise.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# Prepare environment quietly
bash "${ROOT_DIR}/tools/install.sh" >/dev/null 2>&1 || {
  echo "Lint: environment setup failed" >&2
  echo "[]"  # keep stdout valid JSON even on setup failure
  exit 2
}

# Source PATH helper if present
if [[ -f "${ROOT_DIR}/tools/.env.path" ]]; then
  # shellcheck disable=SC1091
  source "${ROOT_DIR}/tools/.env.path"
fi

# Determine lint tool (Node project -> eslint). Prefer local binary.
ESLINT_BIN="${ROOT_DIR}/node_modules/.bin/eslint"
if [[ ! -x "$ESLINT_BIN" ]]; then
  # fallback to PATH
  if command -v eslint >/dev/null 2>&1; then
    ESLINT_BIN="eslint"
  else
    echo "ESLint not available after install" >&2
    echo "[]"
    exit 2
  fi
fi

# Targets: typical TS/JS locations in this monorepo
TARGETS=(
  "packages"
  "apps"
  "scripts"
  "tests"
  "*.js" "*.cjs" "*.mjs" "*.ts"
)

# Run eslint with JSON formatter. We capture to a variable to avoid stdout noise.
set +e
ESLINT_JSON="$($ESLINT_BIN -f json --no-error-on-unmatched-pattern --max-warnings=-1 "${TARGETS[@]}" 2>/dev/null)"
ESLINT_EXIT=$?
set -e

# Transform ESLint JSON to required schema:
# [{ type, path, obj, message, line, column }, ...]
node >/dev/stdout 2>/dev/null <<'NODE'
const fs = require('fs');

function readStdinSync() {
  const BUFSIZE = 1024 * 1024;
  const buf = Buffer.alloc(BUFSIZE);
  let data = '';
  let bytesRead;
  try {
    while ((bytesRead = fs.readSync(0, buf, 0, BUFSIZE, null)) > 0) {
      data += buf.toString('utf8', 0, bytesRead);
      if (bytesRead < BUFSIZE) break;
    }
  } catch (_) {}
  return data.trim();
}

const raw = readStdinSync();
let reports = [];
try { reports = JSON.parse(raw || '[]'); } catch { reports = []; }

const out = [];
for (const file of reports) {
  const filePath = file.filePath || '';
  const messages = Array.isArray(file.messages) ? file.messages : [];
  for (const m of messages) {
    const severity = m.severity || 0; // 1=warn, 2=error
    const fatal = m.fatal ? true : false;
    if (severity === 2 || fatal) {
      out.push({
        type: m.ruleId || (fatal ? 'fatal' : 'error'),
        path: filePath,
        obj: m.nodeType || '',
        message: m.message || '',
        line: String(m.line || 0),
        column: String(m.column || 0)
      });
    }
  }
}

process.stdout.write(JSON.stringify(out));
NODE
STATUS_JSON_EXIT=$?

# Determine exit code: 0 if no critical issues; non-zero otherwise or on failures
if [[ $STATUS_JSON_EXIT -ne 0 ]]; then
  # We already printed something invalid; print empty array to stdout to satisfy JSON-only constraint
  echo "[]"
  exit 2
fi

# If ESLint exit code is 0, no errors; if 1, errors present; other codes indicate operational issues.
if [[ $ESLINT_EXIT -eq 0 ]]; then
  exit 0
elif [[ $ESLINT_EXIT -eq 1 ]]; then
  exit 1
else
  exit 2
fi

