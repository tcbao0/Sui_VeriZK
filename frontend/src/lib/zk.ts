import type { ZKProof, MerkleProof } from '@/types';

// Lazy-load snarkjs to avoid SSR issues
let snarkjsModule: unknown = null;

interface SnarkJsGroth16Proof {
  pi_a: [string, string, string];
  pi_b: [[string, string], [string, string], [string, string]];
  pi_c: [string, string, string];
}

function toFieldString(value: string | number): string {
  if (typeof value === 'number') {
    return value.toString();
  }

  if (value.startsWith('0x')) {
    return BigInt(value).toString();
  }

  return value;
}

async function getSnarkjs() {
  if (!snarkjsModule) {
    snarkjsModule = await import('snarkjs');
  }
  return snarkjsModule as typeof import('snarkjs');
}

/**
 * Generate a Groth16 ZK proof in the browser.
 * Proves that the reviewer's address is in the Merkle tree
 * without revealing which address.
 *
 * @param merkleProof - The Merkle proof for the reviewer's address
 * @param nullifier - A unique nullifier for this (reviewer, paper) pair
 * @returns The generated ZK proof
 */
export async function generateProof(
  merkleProof: MerkleProof,
  nullifier: string,
  merkleRootOverride?: string
): Promise<ZKProof> {
  const snarkjs = await getSnarkjs();

  const wasmPath =
    process.env.NEXT_PUBLIC_ZK_WASM_PATH ?? '/zk/reviewer_auth.wasm';
  const zkeyPath =
    process.env.NEXT_PUBLIC_ZK_PROVING_KEY ?? '/zk/reviewer_auth_final.zkey';
  const merkleRoot =
    merkleRootOverride ?? process.env.NEXT_PUBLIC_MERKLE_ROOT ?? '';

  const { proof } = await snarkjs.groth16.fullProve(
    {
      merkle_root: toFieldString(merkleRoot),
      nullifier: toFieldString(nullifier),
      address_leaf: toFieldString(merkleProof.addressLeaf),
      path: merkleProof.path.map(toFieldString),
      side: merkleProof.side.map(toFieldString),
    },
    wasmPath,
    zkeyPath
  );

  const groth16Proof = proof as SnarkJsGroth16Proof;

  // Override public signals with proper merkle root and nullifier
  return {
    a: [groth16Proof.pi_a[0], groth16Proof.pi_a[1]],
    b: [
      [groth16Proof.pi_b[0][0], groth16Proof.pi_b[0][1]],
      [groth16Proof.pi_b[1][0], groth16Proof.pi_b[1][1]],
    ],
    c: [groth16Proof.pi_c[0], groth16Proof.pi_c[1]],
    publicSignals: [
      merkleRoot,
      nullifier,
    ],
  };
}

/**
 * Verify a ZK proof locally (optional — on-chain verification is authoritative).
 * Useful for pre-validation before submitting to relayer.
 *
 * @param proof - The ZK proof to verify
 * @returns true if valid, false otherwise
 */
export async function verifyProofLocally(proof: ZKProof): Promise<boolean> {
  try {
    const snarkjs = await getSnarkjs();
    const vkeyUrl =
      process.env.NEXT_PUBLIC_VERIFICATION_KEY_URL ?? '/zk/verification_key.json';
    const vkey = await fetch(vkeyUrl).then((r) => r.json());

    return snarkjs.groth16.verify(
      vkey,
      proof.publicSignals,
      proof as Parameters<typeof snarkjs.groth16.verify>[2]
    );
  } catch {
    return false;
  }
}

/**
 * Export proof as JSON for debugging.
 */
export function proofToJSON(proof: ZKProof): string {
  return JSON.stringify(proof, null, 2);
}

/**
 * Parse proof from JSON string.
 */
export function proofFromJSON(json: string): ZKProof {
  const parsed = JSON.parse(json) as ZKProof;
  if (
    !parsed.a ||
    !parsed.b ||
    !parsed.c ||
    !Array.isArray(parsed.publicSignals)
  ) {
    throw new Error('Invalid proof JSON format');
  }
  return parsed;
}
