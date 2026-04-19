import type { MerkleProof } from '@/types';
import { poseidonHash, poseidonHashAsync } from './poseidon';

// Tree depth (matches Circom circuit)
const TREE_DEPTH = 20;
const MERKLE_INPUTS_URL = '/zk/merkle_inputs.json';

interface MerkleCommitteeData {
  merkleRoot: string;
  depth: number;
  reviewers: Record<string, MerkleProof>;
}

let committeeCache: MerkleCommitteeData | null = null;

function normalizeAddress(address: string): string {
  return address.toLowerCase();
}

/**
 * Build a Merkle tree from a list of addresses.
 * Returns the Merkle root and proofs for each address.
 */
export function buildMerkleTree(addresses: string[]): {
  root: string;
  proofs: Map<string, MerkleProof>;
} {
  // Sort addresses for deterministic tree
  const sorted = [...addresses].sort();

  // Hash each address to leaf
  const leaves = sorted.map((addr) => poseidonHash([addr]));

  // Build tree
  let currentLevel = leaves;
  while (currentLevel.length > 1) {
    const nextLevel: string[] = [];
    for (let i = 0; i < currentLevel.length; i += 2) {
      const left = currentLevel[i];
      const right = currentLevel[i + 1] ?? left; // pad with self
      nextLevel.push(poseidonHash([left, right]));
    }
    currentLevel = nextLevel;
  }

  const root = currentLevel[0] ?? leaves[0];

  // Generate proofs for each address
  const proofs = new Map<string, MerkleProof>();
  addresses.forEach((addr, idx) => {
    const { path, side } = generateProofForIndex(sorted, idx, leaves, sorted.length);
    proofs.set(addr, {
      addressLeaf: leaves[idx],
      path,
      side,
    });
  });

  return { root, proofs };
}

/**
 * Generate Merkle proof path and side for a specific index.
 */
function generateProofForIndex(
  sorted: string[],
  idx: number,
  leaves: string[],
  leafCount: number
): { path: string[]; side: number[] } {
  const path: string[] = [];
  const side: number[] = [];
  let n = leafCount;

  for (let level = 0; level < TREE_DEPTH; level++) {
    const isRight = idx % 2 === 1;
    const siblingIdx = isRight ? idx - 1 : idx + 1;

    if (level < Math.ceil(Math.log2(n))) {
      // Valid level
      path.push(leaves[Math.min(siblingIdx, n - 1)]);
      side.push(isRight ? 1 : 0);
      idx = Math.floor(idx / 2);
    } else {
      // Pad to TREE_DEPTH
      path.push(leaves[idx % n]);
      side.push(0);
    }
  }

  return { path, side };
}

/**
 * Get Merkle proof for a given address.
 */
export function getMerkleProof(
  address: string,
  addresses: readonly string[]
): MerkleProof | null {
  const { proofs } = buildMerkleTree([...addresses]);
  return proofs.get(address) ?? null;
}

export async function getMerkleProofAsync(
  address: string,
  addresses?: readonly string[]
): Promise<MerkleProof | null> {
  if (!addresses) {
    const committee = await loadMerkleCommittee();
    const normalized = normalizeAddress(address);

    for (const [reviewerAddress, proof] of Object.entries(committee.reviewers)) {
      if (normalizeAddress(reviewerAddress) === normalized) {
        return proof;
      }
    }

    return null;
  }

  const sorted = [...addresses].sort();
  const leaves = await Promise.all(sorted.map((addr) => poseidonHashAsync([addr])));

  let currentLevel = leaves;
  const levels = [currentLevel];
  while (currentLevel.length > 1) {
    const nextLevel: string[] = [];
    for (let i = 0; i < currentLevel.length; i += 2) {
      const left = currentLevel[i];
      const right = currentLevel[i + 1] ?? left;
      nextLevel.push(await poseidonHashAsync([left, right]));
    }
    currentLevel = nextLevel;
    levels.push(currentLevel);
  }

  const sortedIndex = sorted.indexOf(address);
  if (sortedIndex === -1) {
    return null;
  }

  const path: string[] = [];
  const side: number[] = [];
  let nodeIndex = sortedIndex;

  for (let level = 0; level < levels.length - 1; level += 1) {
    const current = levels[level];
    const isRightNode = nodeIndex % 2 === 1;
    const siblingIndex = isRightNode ? nodeIndex - 1 : nodeIndex + 1;
    const sibling = current[siblingIndex] ?? current[nodeIndex];
    path.push(sibling);
    side.push(isRightNode ? 1 : 0);
    nodeIndex = Math.floor(nodeIndex / 2);
  }

  while (path.length < TREE_DEPTH) {
    path.push('0x' + '00'.repeat(32));
    side.push(0);
  }

  return {
    addressLeaf: leaves[sortedIndex],
    path,
    side,
  };
}

export async function loadMerkleCommittee(): Promise<MerkleCommitteeData> {
  if (committeeCache) {
    return committeeCache;
  }

  const response = await fetch(MERKLE_INPUTS_URL, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Unable to load reviewer committee data.');
  }

  committeeCache = (await response.json()) as MerkleCommitteeData;
  return committeeCache;
}

export async function getCommitteeAddresses(): Promise<string[]> {
  const committee = await loadMerkleCommittee();
  return Object.keys(committee.reviewers);
}

export async function getCommitteeMerkleRoot(): Promise<string> {
  const committee = await loadMerkleCommittee();
  return committee.merkleRoot;
}

export async function isCommitteeReviewer(address: string): Promise<boolean> {
  const committee = await loadMerkleCommittee();
  const normalized = normalizeAddress(address);
  return Object.keys(committee.reviewers).some(
    (reviewerAddress) => normalizeAddress(reviewerAddress) === normalized
  );
}

/**
 * Verify a Merkle proof.
 */
export function verifyMerkleProof(
  addressLeaf: string,
  merkleRoot: string,
  path: string[],
  side: number[]
): boolean {
  let current = addressLeaf;

  for (let i = 0; i < path.length; i++) {
    if (side[i] === 0) {
      current = poseidonHash([current, path[i]]);
    } else {
      current = poseidonHash([path[i], current]);
    }
  }

  return current === merkleRoot;
}
