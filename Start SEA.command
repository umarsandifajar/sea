#!/bin/bash
cd "$(dirname "$0")"

echo "============================================"
echo "  SEA — Cloud Ocean Gateway"
echo "============================================"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js is not installed. Please install Node.js LTS from https://nodejs.org"
  read -p "Press Enter to exit..."
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "Installing dependencies (first run)..."
  npm install
fi

if [ ! -d ".next" ]; then
  echo "Building SEA for first launch..."
  npm run build
fi

echo "Starting SEA on http://localhost:3000 ..."
(sleep 2 && open "http://localhost:3000") &
npm run start
