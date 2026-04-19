/**
 * Poseidon hash implementation.
 * Uses keccak256 as fallback for demo purposes.
 * In production, use circomlibjs buildPoseidon for SNARK-friendly hash.
 */

// Lazy-load circomlibjs for actual Poseidon
type PoseidonFn = ((inputs: bigint[]) => bigint) & {
  F: {
    toString: (n: bigint) => string;
  };
};

let poseidon: PoseidonFn | null = null;

function toHexFieldString(value: bigint): string {
  return `0x${value.toString(16)}`;
}

async function getPoseidon() {
  if (!poseidon) {
    const { buildPoseidon } = await import('circomlibjs');
    poseidon = (await buildPoseidon()) as PoseidonFn;
  }
  return poseidon!;
}

/**
 * Async Poseidon hash - loads circomlibjs on first call.
 */
export async function poseidonHashAsync(inputs: string[]): Promise<string> {
  const p = await getPoseidon();
  const hash = p(inputs.map((s) => BigInt(s)));
  return toHexFieldString(BigInt(p.F.toString(hash)));
}

/**
 * Synchronous Poseidon hash - uses cached instance.
 * Falls back to keccak256 if Poseidon not initialized.
 */
export function poseidonHash(inputs: string[]): string {
  if (!poseidon) {
    // Fallback to simple hash for demo
    // In production, call poseidonHashAsync once during init
    const { sha3_256 } = require('js-sha3') as {
      sha3_256: (data: string) => string;
    };
    const combined = inputs.join('');
    return '0x' + sha3_256(combined);
  }

  const hash = poseidon(inputs.map((s) => BigInt(s)));
  return toHexFieldString(BigInt(poseidon.F.toString(hash)));
}

/**
 * Compute nullifier: hash(address || paperId).
 * Prevents double-voting without revealing identity.
 */
export function computeNullifier(address: string, paperId: string): string {
  return poseidonHash([address, paperId]);
}
