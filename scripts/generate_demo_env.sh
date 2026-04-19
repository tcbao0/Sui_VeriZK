#!/bin/bash
# ============================================
# DeSciHub — Generate .env files for local dev
# ============================================

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "Generating .env files..."

# Root .env
if [ ! -f "$PROJECT_ROOT/.env" ]; then
    cp "$PROJECT_ROOT/.env.example" "$PROJECT_ROOT/.env"
    echo "✅ Created .env from .env.example"
fi

# Frontend .env.local
if [ ! -f "$PROJECT_ROOT/frontend/.env.local" ]; then
    cp "$PROJECT_ROOT/frontend/.env.local.example" "$PROJECT_ROOT/frontend/.env.local"
    echo "✅ Created frontend/.env.local"
fi

# Relayer .env
if [ ! -f "$PROJECT_ROOT/relayer/.env" ]; then
    cat > "$PROJECT_ROOT/relayer/.env" << 'EOF'
RELAYER_NETWORK=testnet
SUI_RPC_URL=https://rpc.testnet.sui.io:443
RELAYER_SECRET_KEY=0xREPLACE_WITH_YOUR_RELAYER_SECRET_KEY
RELAYER_PORT=3001
RELAYER_HOST=0.0.0.0
GAS_BUDGET=100000000
PACKAGE_ID=0xREPLACE_AFTER_CONTRACT_DEPLOY
VERIFIER_OBJECT_ID=0xREPLACE_AFTER_CONTRACT_DEPLOY
LOG_LEVEL=info
ALLOWED_ORIGIN=http://localhost:3000
EOF
    echo "✅ Created relayer/.env"
fi

echo ""
echo "⚠️  IMPORTANT: Update these values:"
echo "   1. .env: RELAYER_SECRET_KEY"
echo "   2. frontend/.env.local: NEXT_PUBLIC_PACKAGE_ID, NEXT_PUBLIC_MERKLE_ROOT"
echo "   3. relayer/.env: RELAYER_SECRET_KEY, PACKAGE_ID, VERIFIER_OBJECT_ID"
echo ""
echo "Then run: npm run setup:zk"
