import {
  SuiClient,
  getFullnodeUrl,
} from '@mysten/sui.js/client';
import {
  TransactionBlock,
} from '@mysten/sui.js/transactions';
import { Ed25519Keypair } from '@mysten/sui.js/keypairs/ed25519';
import { fromB64 } from '@mysten/sui.js/utils';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { logger } from '../utils/logger';

export interface SuiServiceDeps {
  secretKey: string;
  suiRpcUrl: string;
}

export interface SponsorVoteParams {
  paperId: string;
  proof: {
    a: [string, string];
    b: [[string, string], [string, string]];
    c: [string, string];
    publicSignals: string[];
  };
  nullifier: string;
  vote: boolean;
  comment: string;
  verifierObjectId: string;
  packageId: string;
}

export interface SponsorVoteResult {
  txDigest: string;
  success: boolean;
  gasUsed: number;
}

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

  let i = byteLength - 1;
  while (remaining > 0n && i >= 0) {
    bytes[i] = Number(remaining & 0xffn);
    remaining >>= 8n;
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

function convertProofWithRust(proof: SponsorVoteParams['proof']): number[] {
  const repoRoot = path.resolve(__dirname, '../../..');
  const converterScript = path.join(repoRoot, 'scripts', 'convert_proof.js');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'descihub-proof-'));
  const proofPath = path.join(tempDir, 'proof.json');
  const publicPath = path.join(tempDir, 'public.json');

  const snarkjsProof = {
    pi_a: [proof.a[0], proof.a[1], '1'],
    pi_b: [
      [proof.b[0][0], proof.b[0][1]],
      [proof.b[1][0], proof.b[1][1]],
      ['1', '0'],
    ],
    pi_c: [proof.c[0], proof.c[1], '1'],
    protocol: 'groth16',
    curve: 'bn128',
  };

  try {
    fs.writeFileSync(proofPath, JSON.stringify(snarkjsProof));
    fs.writeFileSync(publicPath, JSON.stringify(proof.publicSignals));

    const result = spawnSync('node', [converterScript, proofPath, publicPath], {
      cwd: repoRoot,
      encoding: 'utf8',
    });

    if (result.error) {
      throw new Error(`Proof conversion failed: ${result.error.message}`);
    }

    if ((result.status ?? 1) !== 0) {
      const stderr = `${result.stdout ?? ''}\n${result.stderr ?? ''}`.trim();
      throw new Error(stderr || 'Proof conversion failed.');
    }

    return hexToBytes((result.stdout ?? '').trim());
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

/**
 * Create Sui service instance with keypair from secret key.
 */
export function createSuiService(): SuiService {
  const secretKey = process.env.RELAYER_SECRET_KEY ?? '';
  const suiRpcUrl =
    process.env.SUI_RPC_URL ?? getFullnodeUrl('testnet');

  return new SuiService({ secretKey, suiRpcUrl });
}

export class SuiService {
  private client: SuiClient;
  private keypair: Ed25519Keypair;

  constructor(deps: SuiServiceDeps) {
    this.client = new SuiClient({ url: deps.suiRpcUrl });

    // Derive keypair from secret key
    const sk = deps.secretKey.startsWith('0x')
      ? deps.secretKey.slice(2)
      : deps.secretKey;

    let keypair: Ed25519Keypair;
    if (sk.length === 64) {
      // Raw hex key
      const buffer = Buffer.from(sk, 'hex');
      keypair = Ed25519Keypair.fromSecretKey(buffer);
    } else {
      // Base64 encoded
      keypair = Ed25519Keypair.fromSecretKey(fromB64(sk));
    }

    this.keypair = keypair;
    logger.info('SuiService initialized', {
      address: this.address,
    });
  }

  get address(): string {
    return this.keypair.getPublicKey().toSuiAddress();
  }

  /**
   * Get relayer's SUI balance.
   */
  async getBalance(): Promise<bigint> {
    const coins = await this.client.getCoins({ owner: this.address });
    return coins.data.reduce(
      (sum, coin) => sum + BigInt(coin.balance),
      0n
    );
  }

  /**
   * Sponsor a vote transaction.
   * Builds and submits cast_vote transaction signed by relayer.
   */
  async sponsorVote(params: SponsorVoteParams): Promise<SponsorVoteResult> {
    logger.info('Sponsoring vote', { paperId: params.paperId, vote: params.vote });

    const tx = new TransactionBlock();
    const proofBytes = convertProofWithRust(params.proof);
    const publicInputs = params.proof.publicSignals.map(encodeScalar);

    tx.moveCall({
      target: `${params.packageId}::paper::cast_vote`,
      arguments: [
        tx.object(params.paperId),
        tx.object('0x6'), // Clock
        tx.pure(proofBytes),
        tx.pure(publicInputs),
        tx.pure.address(normalizeAddress(params.nullifier)),
        tx.pure(params.vote),
        tx.pure(params.comment),
        tx.object(params.verifierObjectId),
      ],
    });

    const result = await this.client.signAndExecuteTransactionBlock({
      transactionBlock: tx,
      signer: this.keypair,
      requestType: 'WaitForLocalExecution',
      options: { showEffects: true },
    });

    const gasSummary = result.effects?.gasUsed;
    const gasUsed = Number(
      BigInt(gasSummary?.computationCost ?? 0) +
        BigInt(gasSummary?.storageCost ?? 0) -
        BigInt(gasSummary?.storageRebate ?? 0)
    );

    const success = result.effects?.status?.status === 'success';

    logger.info('Transaction result', {
      txDigest: result.digest,
      success,
      gasUsed,
    });

    return {
      txDigest: result.digest,
      success,
      gasUsed,
    };
  }
}
