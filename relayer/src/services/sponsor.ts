import { SuiService } from './sui';
import { VoteSubmission, VoteSubmissionResult } from '../types';
import { nullifierCache } from '../utils/cache';
import { logger } from '../utils/logger';

export function createSponsorService(
  suiService: SuiService,
  packageId: string,
  verifierObjectId: string
): VoteSponsorService {
  return new VoteSponsorService(suiService, packageId, verifierObjectId);
}

export class VoteSponsorService {
  private suiService: SuiService;
  private packageId: string;
  private verifierObjectId: string;

  constructor(
    suiService: SuiService,
    packageId: string,
    verifierObjectId: string
  ) {
    this.suiService = suiService;
    this.packageId = packageId;
    this.verifierObjectId = verifierObjectId;
  }

  /**
   * Process a vote submission.
   *
   * Security: We do NOT verify the ZK proof here.
   * ZK verification happens on-chain via sui::groth16.
   *
   * We only:
   * 1. Check nullifier hasn't been used (double-vote prevention)
   * 2. Validate ZK proof format
   * 3. Check relayer has enough balance
   * 4. Submit transaction to Sui
   */
  async processVote(submission: VoteSubmission): Promise<VoteSubmissionResult> {
    const { paperId, nullifier, vote, comment, zkProof } = submission;

    logger.info('Processing vote', { paperId, nullifier, vote });

    // 1. Check nullifier cache
    if (nullifierCache.has(nullifier)) {
      logger.warn('Duplicate nullifier rejected', { nullifier });
      return {
        success: false,
        error: 'NULLIFIER_ALREADY_USED',
        errorMessage: 'This vote has already been submitted.',
        statusCode: 409,
      };
    }

    // 2. Validate ZK proof format (NOT the proof itself)
    if (!this.validateProofFormat(zkProof)) {
      return {
        success: false,
        error: 'INVALID_PROOF_FORMAT',
        errorMessage: 'ZK proof format is invalid.',
        statusCode: 400,
      };
    }

    // 3. Check relayer balance
    const balance = await this.suiService.getBalance();
    if (balance < 1_000_000_000n) {
      // < 1 SUI
      logger.error('Relayer balance too low', {
        balance: balance.toString(),
      });
      return {
        success: false,
        error: 'RELAYER_INSUFFICIENT_BALANCE',
        errorMessage: 'Relayer has insufficient balance.',
        statusCode: 503,
      };
    }

    // 4. Submit transaction
    try {
      const result = await this.suiService.sponsorVote({
        paperId,
        proof: zkProof,
        nullifier,
        vote,
        comment,
        verifierObjectId: this.verifierObjectId,
        packageId: this.packageId,
      });

      if (!result.success) {
        return {
          success: false,
          error: 'TRANSACTION_FAILED',
          errorMessage: 'Sui transaction failed.',
          statusCode: 500,
          txDigest: result.txDigest,
        };
      }

      // Mark nullifier as used
      nullifierCache.add(nullifier, paperId);

      return {
        success: true,
        txDigest: result.txDigest,
        gasUsed: result.gasUsed,
        statusCode: 200,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.error('Vote processing failed', { error: message });

      return {
        success: false,
        error: 'PROCESSING_ERROR',
        errorMessage: message,
        statusCode: 500,
      };
    }
  }

  /**
   * Validate ZK proof structure (not the proof itself).
   */
  private validateProofFormat(proof: VoteSubmission['zkProof']): boolean {
    try {
      if (!Array.isArray(proof.a) || proof.a.length !== 2) return false;
      if (typeof proof.a[0] !== 'string' || typeof proof.a[1] !== 'string') return false;

      if (!Array.isArray(proof.b) || proof.b.length !== 2) return false;
      if (!Array.isArray(proof.b[0]) || !Array.isArray(proof.b[1])) return false;
      if (proof.b[0].length !== 2 || proof.b[1].length !== 2) return false;
      if (!proof.b[0].every((x) => typeof x === 'string')) return false;
      if (!proof.b[1].every((x) => typeof x === 'string')) return false;

      if (!Array.isArray(proof.c) || proof.c.length !== 2) return false;
      if (typeof proof.c[0] !== 'string' || typeof proof.c[1] !== 'string') return false;

      if (!Array.isArray(proof.publicSignals)) return false;
      if (proof.publicSignals.length < 2) return false;

      return true;
    } catch {
      return false;
    }
  }
}
