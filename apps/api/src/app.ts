import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { swaggerOptions } from './config/swagger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { logger } from './utils/logger.js';
import { routes } from './routes/index.js';
import path from 'node:path';
import { env } from './config/env.js';
import { ensureUploadDirs, UPLOADS_ROOT } from './config/uploads.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  const allowList = new Set(
    [
      env.FRONTEND_URL,
      env.NODE_ENV !== 'production' ? 'http://localhost:3000' : undefined,
    ].filter((v): v is string => typeof v === 'string' && v.length > 0),
  );

  app.use(
    cors({
      origin: (origin, cb) => {
        // allow non-browser clients (no Origin) + explicit allowlist
        if (!origin) return cb(null, true);
        return cb(null, allowList.has(origin));
      },
      credentials: true,
    }),
  );
  ensureUploadDirs();
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  const isProduction = env.NODE_ENV === 'production';

  // Apply only to /api/v1 (not static uploads or health). Dev dashboards exceed 100 req/15min easily.
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: isProduction ? 500 : 5000,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, data: null, message: 'Too many requests. Please wait and try again.' },
  });
  app.use('/api/v1', apiLimiter);

  app.use(
    morgan('combined', {
      stream: {
        write: (message) => logger.info(message.trim()),
      },
    }),
  );

  const spec = swaggerJSDoc(swaggerOptions);
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec));

  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.get('/api/v1/health', (_req, res) => res.json({ ok: true, service: 'vox-mis-api' }));

  app.use('/uploads', express.static(path.join(UPLOADS_ROOT)));

  app.use('/api/v1', routes);

  app.use(errorHandler);

  return app;
}

