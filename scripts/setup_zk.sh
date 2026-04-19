#!/bin/bash
# ============================================
# DeSciHub - ZK Circuit Setup Script
# ============================================
# Downloads ptau, compiles circuit, runs setup,
# and exports verification key for contract.

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ZK_DIR="$PROJECT_ROOT/zk"
BUILD_DIR="$ZK_DIR/build"

echo "============================================"
echo "DeSciHub - ZK Circuit Setup"
echo "============================================"

# Check prerequisites
if ! command -v circom &> /dev/null; then
    echo "❌ circom not found. Install: https://docs.circom.io/getting-started/installation/"
    exit 1
fi

# Create build directory
mkdir -p "$BUILD_DIR"
touch "$BUILD_DIR/.gitkeep"

cd "$ZK_DIR"

# Step 1: Install dependencies
echo "📦 Installing dependencies..."
npm install

# Step 2: Download Powers of Tau (if not exists)
PTAU_FILE="$BUILD_DIR/pot12_final.ptau"
if [ ! -f "$PTAU_FILE" ]; then
    echo "⬇️  Downloading Powers of Tau (pot12_final.ptau - 2.5GB)..."
    echo "   This may take a while..."
    curl -L "https://hermez.s3-eu-west-1.amazonaws.com/pot12_final.ptau" \
        -o "$PTAU_FILE"
else
    echo "✅ Powers of Tau already exists"
fi

# Step 3: Compile circuit
echo "🔨 Compiling circuit..."
npm run compile

# Step 4: Trusted setup
echo "🔐 Running trusted setup..."
npm run setup
npm run contribute

# Step 5: Export verification key
echo "📤 Exporting verification key..."
npm run export-vkey

echo "============================================"
echo "✅ ZK Setup Complete!"
echo "============================================"
echo ""
echo "Generated files in $BUILD_DIR:"
echo "  - reviewer_auth.r1cs          (circuit constraints)"
echo "  - reviewer_auth_js/           (WASM for proving)"
echo "  - reviewer_auth_final.zkey    (proving key)"
echo "  - verification_key.json       (verification key - COPY TO CONTRACT)"
echo ""
echo "Copy verification_key.json to:"
echo "  $PROJECT_ROOT/contracts/sources/"
