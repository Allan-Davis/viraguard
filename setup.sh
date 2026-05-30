#!/usr/bin/env bash
set -e

echo ""
echo "🧬 ViraGuard — Outbreak Care Platform Setup"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── Check prerequisites ──────────────────────────────────────────────────────
command -v node >/dev/null 2>&1 || { echo "❌  Node.js is required. Install from https://nodejs.org"; exit 1; }
command -v npm  >/dev/null 2>&1 || { echo "❌  npm is required."; exit 1; }

NODE_VER=$(node -e "process.stdout.write(process.versions.node.split('.')[0])")
if [ "$NODE_VER" -lt 18 ]; then
  echo "❌  Node.js 18+ required (found v$(node -v))"
  exit 1
fi

echo "✅  Node.js $(node -v) detected"

# ── Backend setup ────────────────────────────────────────────────────────────
echo ""
echo "📦  Installing backend dependencies..."
cd backend
npm install

if [ ! -f .env ]; then
  cp .env.example .env
  echo "📝  Created backend/.env — edit DATABASE_URL before running with a real DB"
fi

echo "🗄️   Generating Prisma client..."
npx prisma generate

echo "🏗️   Pushing schema to database (SQLite for local dev)..."
# For quick local dev, switch to SQLite if no postgres
if ! grep -q "postgresql" .env; then
  echo "     Using SQLite for local development"
  sed -i '' 's|provider = "postgresql"|provider = "sqlite"|g' prisma/schema.prisma 2>/dev/null || \
  sed -i  's|provider = "postgresql"|provider = "sqlite"|g'  prisma/schema.prisma
  sed -i '' 's|DATABASE_URL=.*|DATABASE_URL="file:./dev.db"|g' .env 2>/dev/null || \
  sed -i  's|DATABASE_URL=.*|DATABASE_URL="file:./dev.db"|g'  .env
fi

npx prisma db push 2>/dev/null || echo "     (Skip — configure DATABASE_URL in backend/.env first)"

echo "🌱  Seeding demo data..."
node src/db/seed.js 2>/dev/null || echo "     (Skip — run manually after DB is configured)"

cd ..

# ── Frontend setup ───────────────────────────────────────────────────────────
echo ""
echo "📦  Installing frontend dependencies..."
cd frontend
npm install

if [ ! -f .env.local ]; then
  echo "NEXT_PUBLIC_API_URL=http://localhost:5000" > .env.local
  echo "📝  Created frontend/.env.local"
fi

cd ..

# ── Done ─────────────────────────────────────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅  Setup complete!"
echo ""
echo "Start the app:"
echo "  Terminal 1:  cd backend  && npm start"
echo "  Terminal 2:  cd frontend && npm run dev"
echo ""
echo "Then open: http://localhost:3000"
echo ""
echo "Demo credentials:"
echo "  Admin:   +254700000000 / Admin1234!"
echo "  Doctor:  +254711000001 / Doctor1234!"
echo "  Patient: +254722000001 / Patient1234!"
echo ""
echo "Or deploy with Docker:"
echo "  cp .env.production .env && docker compose up -d"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
