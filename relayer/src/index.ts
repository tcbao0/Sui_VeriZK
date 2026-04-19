import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { createVoteRouter } from './routes/vote';
import { createHealthRouter } from './routes/health';
import { createSuiService } from './services/sui';
import { createSponsorService } from './services/sponsor';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';
import { VoteSubmissionResult } from './types';

dotenv.config();

const app = express();

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGIN ?? 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    logger.info(`${req.method} ${req.url} ${res.statusCode} ${ms}ms`);
  });
  next();
});

// Services
const suiService = createSuiService();
const sponsorService = createSponsorService(
  suiService,
  process.env.PACKAGE_ID ?? '',
  process.env.VERIFIER_OBJECT_ID ?? ''
);

// Routes
app.use('/health', createHealthRouter(suiService));
app.use('/api/vote', createVoteRouter(sponsorService));

// Error handler
app.use(errorHandler);

// Start
const port = parseInt(process.env.RELAYER_PORT ?? '3001', 10);
const host = process.env.RELAYER_HOST ?? '0.0.0.0';

app.listen(port, host, () => {
  logger.info(`🚀 DeSciHub Relayer running on http://${host}:${port}`);
  logger.info(`   Network: ${process.env.RELAYER_NETWORK ?? 'testnet'}`);
  logger.info(`   Relayer: ${suiService.address}`);
});

export { app };
