#!/bin/bash
set -eu
cd "$(dirname "$0")"
if ! command -v python3 >/dev/null; then echo "Install Python 3.12 first."; exit 1; fi
if [ ! -f web/dist/index.html ]; then
  if ! command -v npm >/dev/null; then
    echo "Install Node.js 24 or later to build the interface from source."
    exit 1
  fi
  (cd web && npm ci && npm run build)
fi
if [ ! -x .venv/bin/python ]; then python3 -m venv .venv; fi
if ! .venv/bin/python -c 'import flask' 2>/dev/null; then
  .venv/bin/python -m pip install -r requirements.txt
fi
echo "Local simulator at http://127.0.0.1:8000 · Token is test unless overridden. Press Ctrl+C to exit."
MD_SIMULATE=1 .venv/bin/python -m controller.app &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for n in {1..40}; do
  sleep 0.25
  kill -0 "$pid" || exit 1
  if curl -fsS http://127.0.0.1:8000/ >/dev/null 2>&1; then
    open http://127.0.0.1:8000/
    break
  fi
done
wait "$pid"
