import express from 'express';
import { getDbStatus } from './config/db.js';
import { THRESHOLDS } from './config/thresholds.js';
import { env } from './config/env.js';
import scanRoutes from './routes/scan.routes.js';
import fixRoutes from './routes/fix.routes.js';
import reviewRoutes from './routes/review.routes.js';
import reportRoutes from './routes/report.routes.js';
import { errorHandler } from './middleware/errorHandler.js';

import { ScanController } from './controllers/scan.controller.js';

export function createApp() {
  const app = express();

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req, res, next) => {
    try {
      const db = await getDbStatus();
      res.json({
        name: 'WebAccess',
        status: 'ok',
        phase: 10,
        timestamp: new Date().toISOString(),
        thresholds: THRESHOLDS,
        llm: {
          provider: env.llm.provider,
          model: env.llm.model,
          configured: Boolean(
            env.llm.apiKey || process.env.LLM_API_KEY || process.env.GEMINI_API_KEY,
          ),
        },
        database: db,
      });
    } catch (err) {
      next(err);
    }
  });

  app.use('/api/scans', scanRoutes);
  app.get('/api/pages/:pageId', ScanController.getPageById);
  app.use('/api/fixes', fixRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/reports', reportRoutes);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found', code: 'NOT_FOUND' });
  });

  app.use(errorHandler);

  return app;
}
