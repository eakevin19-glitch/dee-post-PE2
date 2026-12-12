import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import session from 'express-session';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import { config } from './config';
import { initDatabase } from './db/database';
import { startSchedulerWorker } from './services/schedulerService';
import authRoutes from './routes/authRoutes';
import oauthRoutes from './routes/oauthRoutes';
import mediaRoutes from './routes/mediaRoutes';
import postsRoutes from './routes/postsRoutes';

async function bootstrap() {
  await initDatabase();

  if (!fs.existsSync(config.uploadDir)) {
    fs.mkdirSync(config.uploadDir, { recursive: true });
  }

  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: config.clientUrl,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use(
    session({
      name: 'kevin.sid',
      secret: config.sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.nodeEnv === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      },
    })
  );

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 400,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api', apiLimiter);

  // Serve uploaded media files
  app.use('/uploads', express.static(config.uploadDir));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'KEVIN OFFICIAL – SOCIAL MEDIA SCHEDULER PRO', time: new Date().toISOString() });
  });

  // Mount routes
  app.use('/api/auth', authRoutes);
  app.use('/api', oauthRoutes);
  app.use('/api/media', mediaRoutes);
  app.use('/api', postsRoutes);

  // Serve built React frontend in production
  const clientDist = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.listen(config.port, () => {
    console.log(`====================================================================`);
    console.log(` KEVIN OFFICIAL – SOCIAL MEDIA SCHEDULER PRO`);
    console.log(` API Server listening on http://localhost:${config.port}`);
    console.log(`====================================================================`);
    startSchedulerWorker(15000);
  });
}

bootstrap().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
