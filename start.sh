#!/bin/bash
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

cd "$ROOT/backend"
if [ ! -f .env ]; then
  cp "$ROOT/.env.example" .env
fi
if [ ! -d node_modules ]; then
  npm install
fi
npx prisma generate
npx prisma migrate deploy 2>/dev/null || npx prisma db push --skip-generate
npx prisma db push --skip-generate
if [ "${DEMO_MODE:-true}" != "false" ]; then
  node prisma/seed.js
fi

cd "$ROOT/frontend"
if [ ! -d node_modules ]; then
  npm install
fi

cd "$ROOT/backend"
node server.js &
BACKEND_PID=$!

cleanup() {
  kill "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

cd "$ROOT/frontend"
npm run dev
