import { z } from 'zod';

// ===== ZK Validation Schema =====
export const ZKProofSchema = z.object({
  a: z.tuple([z.string(), z.string()]),
  b: z.tuple([
    z.tuple([z.string(), z.string()]),
    z.tuple([z.string(), z.string()]),
  ]),
  c: z.tuple([z.string(), z.string()]),
  publicSignals: z.array(z.string()),
});

export const VotePayloadSchema = z.object({
  paper_id: z
    .string()
    .regex(/^0x[a-fA-F0-9]+$/, 'Invalid paper_id format'),
  zk_proof: ZKProofSchema,
  nullifier: z
    .string()
    .regex(/^0x[a-fA-F0-9]+$/, 'Invalid nullifier format'),
  vote: z.boolean(),
  comment: z.string().max(500, 'Comment too long').default(''),
});

// ===== Relayer Types =====
export interface VoteSubmission {
  paperId: string;
  zkProof: z.infer<typeof ZKProofSchema>;
  nullifier: string;
  vote: boolean;
  comment: string;
  submittedAt: number;
  ipAddress: string;
}

export interface VoteSubmissionResult {
  success: boolean;
  error?: string;
  errorMessage?: string;
  statusCode: number;
  txDigest?: string;
  gasUsed?: number;
}

export interface SponsorTxResult {
  txDigest: string;
  success: boolean;
  gasUsed: number;
  error?: string;
}

export interface RelayerConfig {
  secretKey: string;
  port: number;
  host: string;
  gasBudget: number;
  suiRpcUrl: string;
  network: 'devnet' | 'testnet' | 'mainnet';
}
