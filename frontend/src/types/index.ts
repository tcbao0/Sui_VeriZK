// ===== Paper Types =====
export type PaperStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Paper {
  id: string; // Object ID on Sui
  author: string; // Sui address
  blobId: string; // Walrus blob ID
  title: string;
  status: PaperStatus;
  approveCount: number;
  rejectCount: number;
  createdAt: number; // Unix timestamp (ms)
  deadline: number; // Unix timestamp (ms)
  merkleRoot: string; // Hex string
  verificationKey: string; // Base64 encoded
}

// ===== ZK Types =====
export interface ZKProof {
  a: [string, string]; // Groth16 proof element A
  b: [[string, string], [string, string]]; // Groth16 proof element B
  c: [string, string]; // Groth16 proof element C
  publicSignals: string[]; // [merkle_root, nullifier]
}

export interface MerkleProof {
  addressLeaf: string; // Hash of reviewer wallet address
  path: string[]; // Merkle proof path (20 elements)
  side: number[]; // Direction at each level (0=left, 1=right)
}

// ===== Vote Payload =====
export type VoteChoice = 'approve' | 'reject';

export interface VotePayload {
  paperId: string;
  zkProof: ZKProof;
  nullifier: string; // Hash(reviewer_address || paper_id)
  vote: VoteChoice;
  comment: string;
}

// ===== Events =====
export interface ReviewEvent {
  paperId: string;
  voter: string; // Always 0x0 (anonymous)
  vote: boolean; // true=approve, false=reject
  comment: string;
  timestamp: number;
}

export interface FinalizedEvent {
  paperId: string;
  status: PaperStatus;
  approveCount: number;
  rejectCount: number;
  timestamp: number;
}

// ===== Walrus =====
export interface UploadResult {
  blobId: string;
  epochsCertified: number;
}

export interface WalrusConfig {
  publisherUrl: string;
  aggregatorUrl: string;
}

// ===== Sui Config =====
export interface SuiConfig {
  network: 'devnet' | 'testnet' | 'mainnet';
  packageId: string;
  verifierObjectId?: string; // Verifier shared object
  relayerUrl: string;
  merkleRoot: string;
  demoMode: boolean;
}

// ===== Wallet =====
export interface WalletState {
  address: string | null;
  connected: boolean;
  connecting: boolean;
  error: string | null;
}

// ===== API Responses =====
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface VoteSubmitResponse {
  txDigest: string;
  timestamp: number;
}
