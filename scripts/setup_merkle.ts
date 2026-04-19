/**
 * DeSciHub — Merkle Tree Setup Script
 * ===================================
 * Generates Merkle root and proofs for 5 demo reviewers.
 *
 * Run: npx ts-node scripts/setup_merkle.ts
 *
 * Outputs:
 *   - zk/build/merkle_proofs.json   (proofs per reviewer)
 *   - frontend/.env.local            (NEXT_PUBLIC_MERKLE_ROOT updated)
 */

import * as fs from 'fs';
import * as path from 'path';

const PROJECT_ROOT = path.resolve(__dirname, '..');
const ZK_BUILD = path.join(PROJECT_ROOT, 'zk', 'build');
const FRONTEND_ENV = path.join(PROJECT_ROOT, 'frontend', '.env.local');
const ROOT_ENV = path.join(PROJECT_ROOT, '.env');

const DEFAULT_REVIEWER_ADDRESSES = [
  '0x227fc3e374d99cef56185046cbddfa258159f960012cfedef26801e63d9a1df6',
  '0x3cde8e2ba03e68beb6790364f2cef0414178dae2a1356fdfa48f44776247a273',
  '0x5f3b1a29f32f8da85a4056a1e0fdc6e087d20d7088134dc74a74514fe9392e48',
  '0x00cdd6ca452c89076fc97f2ed97f076b120fb7424b1d02694ce4c2905b4f11ca',
  '0x7812d94028daae9cca2aefde36f86d0477e6e4398ca7cf6d3e0cf085a6c49d79',
] as const;

function loadReviewerAddresses(): string[] {
  try {
    const envContent = fs.readFileSync(ROOT_ENV, 'utf-8');
    const reviewers = envContent
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.startsWith('NEXT_PUBLIC_REVIEWER_'))
      .map((line) => line.split('=')[1]?.trim())
      .filter((value): value is string => Boolean(value));

    if (reviewers.length > 0) {
      return reviewers;
    }
  } catch {
    // Fall back to defaults when .env is missing or unreadable.
  }

  return [...DEFAULT_REVIEWER_ADDRESSES];
}

interface MerkleProof {
  addressLeaf: string;
  path: string[];
  side: number[];
}

/**
 * Simple Poseidon-like hash for demo.
 * Uses keccak256 (js-sha3) — NOT SNARK-friendly.
 * In production, use circomlibjs buildPoseidon for real Poseidon.
 */
function poseidonHash(inputs: string[]): string {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { sha3_256 } = require('js-sha3') as { sha3_256: (data: string) => string };
  const combined = inputs.join('');
  return '0x' + sha3_256(combined);
}

function buildMerkleTree(addresses: readonly string[]): {
  root: string;
  proofs: Map<string, MerkleProof>;
} {
  const sorted = [...addresses].sort();
  const leaves = sorted.map((addr) => poseidonHash([addr]));

  let currentLevel = leaves;
  while (currentLevel.length > 1) {
    const nextLevel: string[] = [];
    for (let i = 0; i < currentLevel.length; i += 2) {
      const left = currentLevel[i]!;
      const right = currentLevel[i + 1] ?? left;
      nextLevel.push(poseidonHash([left, right]));
    }
    currentLevel = nextLevel;
  }

  const root = currentLevel[0] ?? leaves[0];

  const proofs = new Map<string, MerkleProof>();
  addresses.forEach((addr, idx) => {
    const { path: merklePath, side } = generateProofForIndex(sorted, idx, leaves, sorted.length);
    proofs.set(addr, {
      addressLeaf: leaves[idx]!,
      path: merklePath,
      side,
    });
  });

  return { root, proofs };
}

function generateProofForIndex(
  sorted: string[],
  idx: number,
  leaves: string[],
  leafCount: number
): { path: string[]; side: number[] } {
  const TREE_DEPTH = 20;
  const path: string[] = [];
  const side: number[] = [];
  let n = leafCount;

  for (let level = 0; level < TREE_DEPTH; level++) {
    const isRight = idx % 2 === 1;
    const siblingIdx = isRight ? idx - 1 : idx + 1;

    if (level < Math.ceil(Math.log2(n))) {
      path.push(leaves[Math.min(siblingIdx, n - 1)]!);
      side.push(isRight ? 1 : 0);
      idx = Math.floor(idx / 2);
    } else {
      path.push(leaves[idx % n]!);
      side.push(0);
    }
  }

  return { path, side };
}

async function main() {
  console.log('============================================');
  console.log('DeSciHub — Merkle Tree Setup');
  console.log('============================================');
  console.log('');

  const reviewerAddresses = loadReviewerAddresses();
  const { root, proofs } = buildMerkleTree(reviewerAddresses);

  console.log(`Merkle Root: ${root}`);
  console.log('');

  // ---- Save merkle_proofs.json ----
  fs.mkdirSync(ZK_BUILD, { recursive: true });

  const proofsJson: Record<string, MerkleProof> = {};
  reviewerAddresses.forEach((addr) => {
    const proof = proofs.get(addr);
    if (proof) proofsJson[addr] = proof;
  });

  fs.writeFileSync(
    path.join(ZK_BUILD, 'merkle_proofs.json'),
    JSON.stringify({ merkleRoot: root, depth: 20, reviewers: proofsJson }, null, 2)
  );
  console.log(`✅ Saved merkle_proofs.json to zk/build/`);

  // ---- Update frontend/.env.local ----
  let envContent = '';
  try {
    envContent = fs.readFileSync(FRONTEND_ENV, 'utf-8');
  } catch {
    console.error(`⚠️  Could not read ${FRONTEND_ENV} — skipping .env.local update`);
  }

  if (envContent) {
    const updated = envContent.replace(
      /NEXT_PUBLIC_MERKLE_ROOT=.*/,
      `NEXT_PUBLIC_MERKLE_ROOT=${root}`
    );
    fs.writeFileSync(FRONTEND_ENV, updated);
    console.log('✅ Updated frontend/.env.local with NEXT_PUBLIC_MERKLE_ROOT');
  }

  // ---- Print each reviewer proof ----
  console.log('');
  console.log('━━━━━ Reviewer Proofs ━━━━━');

  reviewerAddresses.forEach((addr) => {
    const proof = proofs.get(addr);
    if (!proof) return;

    console.log(`\nReviewer: ${addr}`);
    console.log(`  address_leaf : ${proof.addressLeaf}`);
    console.log(`  path (${proof.path.length} elements) : [${proof.path.slice(0, 3).join(', ')}, ...]`);
    console.log(`  side         : [${proof.side.slice(0, 3).join(', ')}, ...]`);

    // Full detail
    console.log(`  path[] : [${proof.path.join(',')}]`);
    console.log(`  side[] : [${proof.side.join(',')}]`);
  });

  console.log('');
  console.log('============================================');
  console.log('✅ Merkle Setup Complete!');
  console.log('');
  console.log('Next steps:');
  console.log('  1. Update contract merkle_root in VerifierConfig');
  console.log('  2. Run: npm run setup:zk    (if not done yet)');
  console.log('  3. Run: npm run dev         (start frontend)');
}

main().catch((err) => {
  console.error('❌ Merkle setup failed:', err);
  process.exit(1);
});
