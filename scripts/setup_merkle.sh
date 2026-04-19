#!/bin/bash
# ============================================
# DeSciHub — Setup Merkle Tree for Demo
# ============================================
# Generates Merkle root and proofs for 5 demo reviewers.
# Run: npx ts-node scripts/setup_merkle.ts

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ZK_BUILD="$PROJECT_ROOT/zk/build"
FRONTEND_ENV="$PROJECT_ROOT/frontend/.env.local"

echo "============================================"
echo "DeSciHub — Merkle Tree Setup"
echo "============================================"

# Run the merkle setup script
cd "$PROJECT_ROOT"
npx ts-node -e "
const { buildMerkleTree, DEMO_REVIEWER_ADDRESSES } = require('./frontend/src/lib/merkle');
const fs = require('fs');
const path = require('path');

const { root, proofs } = buildMerkleTree([...DEMO_REVIEWER_ADDRESSES]);

console.log('');
console.log('Merkle Root:', root);
console.log('');

// Save merkle_proofs.json
const proofsJson = {};
[...DEMO_REVIEWER_ADDRESSES].forEach(addr => {
  const proof = proofs.get(addr);
  if (proof) {
    proofsJson[addr] = proof;
  }
});

fs.mkdirSync('$ZK_BUILD', { recursive: true });
fs.writeFileSync(
  path.join('$ZK_BUILD', 'merkle_proofs.json'),
  JSON.stringify({ merkleRoot: root, reviewers: proofsJson }, null, 2)
);

console.log('Saved to zk/build/merkle_proofs.json');
"
