import { getFullnodeUrl, SuiClient } from '@mysten/sui/client';
import { Transaction } from '@mysten/sui/transactions';

export const network = (
  process.env.NEXT_PUBLIC_SUI_NETWORK as 'mainnet' | 'testnet' | 'devnet'
) ?? 'testnet';

export const client = new SuiClient({ url: getFullnodeUrl(network) });

export const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID ?? '';
export const VERIFIER_OBJECT_ID = process.env.NEXT_PUBLIC_VERIFIER_OBJECT_ID ?? '';
export const MERKLE_ROOT = process.env.NEXT_PUBLIC_MERKLE_ROOT ?? '';

function hexToBytes(hex: string): number[] {
  const normalized = hex.startsWith('0x') ? hex.slice(2) : hex;
  const evenHex = normalized.length % 2 === 0 ? normalized : `0${normalized}`;
  if (!evenHex) return [];

  const bytes: number[] = [];
  for (let i = 0; i < evenHex.length; i += 2) {
    bytes.push(parseInt(evenHex.slice(i, i + 2), 16));
  }
  return bytes;
}

function bigintToBeBytes(value: bigint, byteLength = 32): number[] {
  let remaining = value;
  const bytes = Array<number>(byteLength).fill(0);
  const zero = BigInt(0);
  const mask = BigInt(255);
  const shift = BigInt(8);

  let i = byteLength - 1;
  while (remaining > zero && i >= 0) {
    bytes[i] = Number(remaining & mask);
    remaining >>= shift;
    i -= 1;
  }

  return bytes;
}

function fieldToBeBytes(value: string, byteLength = 32): number[] {
  if (value.startsWith('0x')) {
    const bytes = hexToBytes(value);
    const padded = Array<number>(byteLength).fill(0);
    const truncated = bytes.slice(-byteLength);
    padded.splice(byteLength - truncated.length, truncated.length, ...truncated);
    return padded;
  }

  return bigintToBeBytes(BigInt(value), byteLength);
}

function encodeScalar(signal: string): number[] {
  return fieldToBeBytes(signal);
}

function normalizeAddress(value: string): string {
  if (value.startsWith('0x')) {
    return `0x${value.slice(2).padStart(64, '0').slice(-64)}`;
  }

  return `0x${BigInt(value).toString(16).padStart(64, '0').slice(-64)}`;
}

function proofHexToBytes(parts: string[]): number[] {
  return parts.flatMap((part) => [...fieldToBeBytes(part)].reverse());
}

function packGroth16Proof(zkProof: {
  a: [string, string];
  b: [[string, string], [string, string]];
  c: [string, string];
}): number[] {
  return [
    ...proofHexToBytes([zkProof.a[0], zkProof.a[1]]),
    ...proofHexToBytes([
      zkProof.b[0][0],
      zkProof.b[0][1],
      zkProof.b[1][0],
      zkProof.b[1][1],
    ]),
    ...proofHexToBytes([zkProof.c[0], zkProof.c[1]]),
  ];
}

/**
 * Build transaction for creating a new paper on Sui.
 */
export function buildCreatePaperTransaction(blobId: string, title: string) {
  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::paper::create_paper`,
    arguments: [
      tx.object('0x6'), // Clock object
      tx.pure.string(blobId),
      tx.pure.string(title),
      tx.pure.vector('u8', hexToBytes(MERKLE_ROOT)),
    ],
  });

  return tx;
}

/**
 * Cast an anonymous vote (via Relayer sponsorship).
 * Frontend generates ZK proof and sends to relayer.
 * This function is kept for direct voting (if user has gas).
 */
export function buildCastVoteTransaction(
  paperId: string,
  zkProof: {
    a: [string, string];
    b: [[string, string], [string, string]];
    c: [string, string];
    publicSignals: string[];
  },
  nullifier: string,
  vote: boolean,
  comment: string
) {
  const tx = new Transaction();
  const proofBytes = packGroth16Proof(zkProof);
  const publicInputs = zkProof.publicSignals.map(encodeScalar);

  tx.moveCall({
    target: `${PACKAGE_ID}::paper::cast_vote`,
    arguments: [
      tx.object(paperId),
      tx.object('0x6'), // Clock
      tx.pure.vector('u8', proofBytes),
      tx.pure.vector('vector<u8>', publicInputs),
      tx.pure.address(normalizeAddress(nullifier)),
      tx.pure.bool(vote),
      tx.pure.string(comment),
      tx.object(VERIFIER_OBJECT_ID),
    ],
  });

  return tx;
}

/**
 * Build transaction for finalizing a paper after the voting deadline has passed.
 */
export function buildFinalizePaperTransaction(paperId: string) {
  const tx2 = new Transaction();
  tx2.moveCall({
    target: `${PACKAGE_ID}::paper::finalize_paper`,
    arguments: [tx2.object(paperId), tx2.object('0x6')],
  });

  return tx2;
}
