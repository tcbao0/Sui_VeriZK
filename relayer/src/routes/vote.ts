import { Router, Request, Response } from 'express';
import { VotePayloadSchema, VoteSubmission } from '../types';
import { VoteSponsorService } from '../services/sponsor';
import { rateLimitMiddleware } from '../middleware/rateLimit';
import { getClientIp } from '../utils/rateLimit';
import { logger } from '../utils/logger';

export function createVoteRouter(sponsorService: VoteSponsorService): Router {
  const router = Router();

  /**
   * POST /api/vote
   *
   * Submit an anonymous vote.
   * The ZK proof is validated ON-CHAIN, not here.
   * This endpoint forwards the transaction to Sui via the relayer.
   *
   * Request body:
   * {
   *   "paper_id": "0x...",
   *   "zk_proof": { "a": [...], "b": [...], "c": [...], "publicSignals": [...] },
   *   "nullifier": "0x...",
   *   "vote": true,
   *   "comment": "..."
   * }
   */
  router.post(
    '/',
    rateLimitMiddleware,
    async (req: Request, res: Response) => {
      const startTime = Date.now();

      // Validate request body
      const parseResult = VotePayloadSchema.safeParse(req.body);
      if (!parseResult.success) {
        const details = parseResult.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        }));
        const errorMessage = details.length
          ? details.map((detail) => `${detail.path}: ${detail.message}`).join('; ')
          : 'Request body validation failed.';

        logger.warn('Invalid vote payload', {
          errors: parseResult.error.issues,
          ip: getClientIp(req),
        });
        return res.status(400).json({
          success: false,
          error: 'INVALID_PAYLOAD',
          errorMessage,
          message: 'Request body validation failed.',
          details,
        });
      }

      const payload = parseResult.data;

      const submission: VoteSubmission = {
        paperId: payload.paper_id,
        zkProof: payload.zk_proof,
        nullifier: payload.nullifier,
        vote: payload.vote,
        comment: payload.comment,
        submittedAt: Date.now(),
        ipAddress: getClientIp(req) ?? 'unknown',
      };

      const result = await sponsorService.processVote(submission);

      const duration = Date.now() - startTime;
      logger.info('Vote processed', {
        success: result.success,
        statusCode: result.statusCode,
        duration: `${duration}ms`,
        txDigest: result.txDigest,
      });

      res.status(result.statusCode).json(result);
    }
  );

  return router;
}
