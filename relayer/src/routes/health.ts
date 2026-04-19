import { Router, Request, Response } from 'express';
import { SuiService } from '../services/sui';
import { nullifierCache } from '../utils/cache';

export function createHealthRouter(suiService: SuiService): Router {
  const router = Router();

  /**
   * GET /health
   *
   * Health check endpoint.
   * Returns relayer status, balance, and pending vote count.
   */
  router.get('/', async (_req: Request, res: Response) => {
    const balance = await suiService.getBalance();

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      relayer: {
        address: suiService.address,
        balance: balance.toString(),
        pendingVotes: nullifierCache.size(),
      },
      network: process.env.RELAYER_NETWORK ?? 'testnet',
    });
  });

  return router;
}
