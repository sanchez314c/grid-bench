#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if ! command -v node &>/dev/null; then
  echo "Node.js not found. Install Node.js 24+ first."
  exit 1
fi

NODE_MAJOR=$(node -v | sed 's/v\([0-9]*\).*/\1/')
if [ "$NODE_MAJOR" -lt 22 ]; then
  echo "Node.js $NODE_MAJOR detected, need 22+. Update Node.js."
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Installing dependencies..."
  npm ci
  echo "Rebuilding native modules for Electron..."
  npm run rebuild
fi

echo "Starting GridBench in dev mode..."
npm run dev
