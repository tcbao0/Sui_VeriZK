#!/bin/bash
# ============================================
# DeSciHub - Deploy Smart Contract to Sui
# ============================================
# Usage: ./scripts/deploy_contract.sh [network]
#   network: testnet (default) | devnet | mainnet
#
# After running this script you will have:
#   - PACKAGE_ID      (for frontend/.env.local and relayer/.env)
#   - VERIFIER_OBJECT_ID  (for relayer/.env and frontend/.env.local)
#
# This script expects zk/build/vkey_move_args.json to contain Arkworks/Sui-compatible
# raw verifying-key bytes. Do not pass base64(JSON) into create_verifier_config.

set -e

NETWORK=${1:-testnet}
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONTRACT_DIR="$PROJECT_ROOT/contracts"
ZK_BUILD="$PROJECT_ROOT/zk/build"

echo "============================================"
echo "DeSciHub - Deploying to Sui $NETWORK"
echo "============================================"

# Check if Sui CLI is installed
if ! command -v sui &> /dev/null; then
    echo "❌ Sui CLI not found. Install from: https://docs.sui.io/build/sui-install"
    exit 1
fi

# Check ZK artifacts exist
if [ ! -f "$ZK_BUILD/verification_key.json" ]; then
    echo "❌ ZK artifacts not found. Run: cd zk && npm run all"
    exit 1
fi

# Check merkle root
if [ ! -f "$PROJECT_ROOT/frontend/.env.local" ]; then
    echo "⚠️  No frontend/.env.local found. Skipping MERKLE_ROOT."
    MERKLE_ROOT=""
else
    MERKLE_ROOT=$(grep "NEXT_PUBLIC_MERKLE_ROOT" "$PROJECT_ROOT/frontend/.env.local" | cut -d= -f2)
fi

if [ -z "$MERKLE_ROOT" ]; then
    echo "⚠️  NEXT_PUBLIC_MERKLE_ROOT not set in frontend/.env.local"
    echo "   Run: npx ts-node scripts/setup_merkle.ts"
fi

echo ""
echo "Step 1/2 — Publishing package to $NETWORK..."

echo "Switching active Sui env to $NETWORK..."
sui client switch --env "$NETWORK" >/dev/null

# Publish contract
PUBLISH_OUTPUT=$(sui client publish \
    --gas-budget 100000000 \
    "$CONTRACT_DIR" 2>&1)

echo "$PUBLISH_OUTPUT"

# Extract package ID
PACKAGE_ID=$(echo "$PUBLISH_OUTPUT" | grep -oP 'PackageID:\s+\K0x[a-fA-F0-9]{64}' | head -1)
if [ -z "$PACKAGE_ID" ]; then
    PACKAGE_ID=$(echo "$PUBLISH_OUTPUT" | grep -oP '0x[a-fA-F0-9]{64}' | head -1)
fi

if [ -z "$PACKAGE_ID" ]; then
    echo "❌ Failed to extract package ID from publish output"
    echo "   Check Sui CLI configuration and network connectivity."
    exit 1
fi

echo ""
echo "Step 2/2 — Creating VerifierConfig..."

# Generate Sui-compatible verifying-key bytes from snarkjs output.
echo "Generating verifying-key bytes..."
node "$PROJECT_ROOT/scripts/convert_vkey.js"

if [ ! -f "$ZK_BUILD/vkey_move_args.json" ]; then
    echo "❌ Failed to generate zk/build/vkey_move_args.json"
    exit 1
fi

VK_HEX=$(node -e "console.log(JSON.parse(require('fs').readFileSync('$ZK_BUILD/vkey_move_args.json', 'utf8')).vk_hex)")

echo "  Package ID       : $PACKAGE_ID"
echo "  Merkle root      : ${MERKLE_ROOT:-<not set>}"
echo "  VK bytes         : ${VK_HEX:0:60}..."
echo ""
echo "Calling create_verifier_config..."

# Call create_verifier_config on-chain
VERIFIER_OUTPUT=$(sui client call \
    --package "$PACKAGE_ID" \
    --module verifier \
    --function create_verifier_config \
    --args "$VK_HEX" "$MERKLE_ROOT" \
    --gas-budget 50000000 2>&1)

echo "$VERIFIER_OUTPUT"

# Extract VerifierConfig object ID
VERIFIER_OBJECT_ID=$(echo "$VERIFIER_OUTPUT" | grep -oP 'ObjectID:\s+\K0x[a-fA-F0-9]{64}' | head -1)
if [ -z "$VERIFIER_OBJECT_ID" ]; then
    VERIFIER_OBJECT_ID=$(echo "$VERIFIER_OUTPUT" | grep -oP '0x[a-fA-F0-9]{64}' | head -1)
fi

if [ -z "$VERIFIER_OBJECT_ID" ]; then
    echo "❌ Failed to extract VerifierConfig object ID"
    echo "   You may need to find it manually via:"
    echo "   sui client objects --owner $(sui client active-address)"
    exit 1
fi

echo ""
echo "============================================"
echo "✅ Deployment Complete!"
echo "============================================"
echo ""
echo "  PACKAGE_ID          : $PACKAGE_ID"
echo "  VERIFIER_OBJECT_ID  : $VERIFIER_OBJECT_ID"
echo ""
echo "============================================"
echo "Update your .env files:"
echo "============================================"
echo ""
echo "# relayer/.env"
echo "PACKAGE_ID=$PACKAGE_ID"
echo "VERIFIER_OBJECT_ID=$VERIFIER_OBJECT_ID"
echo ""
echo "# frontend/.env.local"
echo "NEXT_PUBLIC_PACKAGE_ID=$PACKAGE_ID"
echo ""
echo "# Also update NEXT_PUBLIC_VERIFIER_OBJECT_ID if used by frontend"
echo ""

# Auto-update relayer/.env if it exists
if [ -f "$PROJECT_ROOT/relayer/.env" ]; then
    sed -i.bak \
        -e "s/^PACKAGE_ID=.*/PACKAGE_ID=$PACKAGE_ID/" \
        -e "s/^VERIFIER_OBJECT_ID=.*/VERIFIER_OBJECT_ID=$VERIFIER_OBJECT_ID/" \
        "$PROJECT_ROOT/relayer/.env"
    echo "✅ Updated relayer/.env"
fi

# Auto-update frontend/.env.local if it exists
if [ -f "$PROJECT_ROOT/frontend/.env.local" ]; then
    sed -i.bak \
        -e "s|^NEXT_PUBLIC_PACKAGE_ID=.*|NEXT_PUBLIC_PACKAGE_ID=$PACKAGE_ID|" \
        "$PROJECT_ROOT/frontend/.env.local"
    echo "✅ Updated frontend/.env.local"
fi

echo ""
echo "Next steps:"
echo "  1. Fund relayer wallet: send >= 10 SUI to relayer address"
echo "  2. Start relayer:       cd relayer && npm run dev"
echo "  3. Start frontend:      cd frontend && npm run dev"
