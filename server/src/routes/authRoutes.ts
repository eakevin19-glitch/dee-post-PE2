import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { queryOne, runSql, logActivity } from '../db/database';
import { requireAuth } from '../middleware/auth';
import { isMetaConfigured, config } from '../config';

const router = Router();

const loginSchema = z.object({
  email: z.string().email('Valid email address is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const profileSchema = z.object({
  name: z.string().min(2).max(100),
  timezone: z.string().min(2).max(64),
});

router.post('/login', async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message });
    return;
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = queryOne<{
    id: string;
    email: string;
    password_hash: string;
    name: string;
    timezone: string;
  }>('SELECT * FROM users WHERE email = ?', [email]);

  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const valid = await bcrypt.compare(parsed.data.password, user.password_hash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  req.session.userId = user.id;
  logActivity(user.id, 'info', 'USER_LOGIN', `Signed in from ${req.ip || 'local session'}`);

  res.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      timezone: user.timezone,
    },
    metaConfigured: isMetaConfigured(),
    metaConfig: {
      graphVersion: config.meta.graphVersion,
      redirectUri: config.meta.redirectUri,
      scopes: config.meta.scopes.split(','),
    },
  });
});

router.post('/logout', (req: Request, res: Response) => {
  req.session.destroy(() => {
    res.clearCookie('kevin.sid');
    res.json({ success: true });
  });
});

router.get('/me', requireAuth, (req: Request, res: Response) => {
  const user = queryOne<{
    id: string;
    email: string;
    name: string;
    timezone: string;
  }>('SELECT id, email, name, timezone FROM users WHERE id = ?', [req.session.userId!]);

  if (!user) {
    res.status(401).json({ error: 'User session invalid' });
    return;
  }

  res.json({
    user,
    metaConfigured: isMetaConfigured(),
    metaConfig: {
      graphVersion: config.meta.graphVersion,
      redirectUri: config.meta.redirectUri,
      scopes: config.meta.scopes.split(','),
      maxUploadSizeMb: Math.round(config.maxUploadSizeBytes / (1024 * 1024)),
    },
  });
});

router.put('/profile', requireAuth, (req: Request, res: Response) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message });
    return;
  }

  runSql('UPDATE users SET name = ?, timezone = ? WHERE id = ?', [
    parsed.data.name,
    parsed.data.timezone,
    req.session.userId!,
  ]);

  logActivity(req.session.userId!, 'info', 'PROFILE_UPDATED', `Updated timezone to ${parsed.data.timezone}`);
  res.json({ success: true });
});

export default router;
