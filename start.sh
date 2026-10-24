#!/usr/bin/env bash
# Starts neon-drop in the foreground. Reads PORT (default 3000), binds 0.0.0.0.
set -euo pipefail
cd "$(dirname "$0")"
export PORT="${PORT:-3000}"
export HOST="${HOST:-0.0.0.0}"
exec node server.js
