import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from '../middleware/auth';
import { queryAll, queryOne, runSql, logActivity } from '../db/database';
import { executePostPublication } from '../services/schedulerService';

const router = Router();

const createPostSchema = z.object({
  title: z.string().min(1, 'Post title is required').max(180),
  caption: z.string().max(63206).default(''),
  mode: z.enum(['draft', 'now', 'schedule']),
  scheduledAt: z.string().nullable().optional(),
  timezone: z.string().default('UTC'),
  targetAccountIds: z.array(z.string()).default([]),
  mediaIds: z.array(z.string()).default([]),
});

const updatePostSchema = z.object({
  title: z.string().min(1).max(180).optional(),
  caption: z.string().max(63206).optional(),
  scheduledAt: z.string().nullable().optional(),
  timezone: z.string().optional(),
  targetAccountIds: z.array(z.string()).optional(),
  mediaIds: z.array(z.string()).optional(),
  status: z.enum(['draft', 'scheduled']).optional(),
});

function hydratePost(row: any) {
  return {
    ...row,
    target_account_ids: JSON.parse(row.target_account_ids || '[]'),
    media_ids: JSON.parse(row.media_ids || '[]'),
    publish_results: JSON.parse(row.publish_results || '[]'),
  };
}

router.get('/posts', requireAuth, (req: Request, res: Response) => {
  const status = typeof req.query.status === 'string' ? req.query.status : 'all';
  let sql = 'SELECT * FROM posts WHERE user_id = ?';
  const params: unknown[] = [req.session.userId!];

  if (status !== 'all') {
    sql += ' AND status = ?';
    params.push(status);
  }

  sql += ' ORDER BY COALESCE(scheduled_at, created_at) DESC';
  const rows = queryAll(sql, params);
  res.json({ posts: rows.map(hydratePost) });
});

router.post('/posts', requireAuth, async (req: Request, res: Response) => {
  const parsed = createPostSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message });
    return;
  }

  const { title, caption, mode, scheduledAt, timezone, targetAccountIds, mediaIds } = parsed.data;

  if (!caption.trim() && mediaIds.length === 0) {
    res.status(400).json({ error: 'Provide either a post caption or attach an image/video.' });
    return;
  }

  if ((mode === 'now' || mode === 'schedule') && targetAccountIds.length === 0) {
    res.status(400).json({ error: 'Select at least one connected Facebook Page before publishing or scheduling.' });
    return;
  }

  if (mode === 'schedule') {
    if (!scheduledAt) {
      res.status(400).json({ error: 'Scheduled date and time are required.' });
      return;
    }
    const schedTime = new Date(scheduledAt).getTime();
    if (Number.isNaN(schedTime) || schedTime <= Date.now() - 30_000) {
      res.status(400).json({ error: 'Scheduled time must be in the future.' });
      return;
    }
  }

  const id = uuidv4();
  const now = new Date().toISOString();
  const initialStatus = mode === 'draft' ? 'draft' : mode === 'schedule' ? 'scheduled' : 'processing';

  runSql(
    `INSERT INTO posts
     (id, user_id, title, caption, status, scheduled_at, timezone, target_account_ids, media_ids, publish_results, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?)`,
    [
      id,
      req.session.userId!,
      title.trim(),
      caption,
      initialStatus,
      mode === 'schedule' ? new Date(scheduledAt!).toISOString() : null,
      timezone,
      JSON.stringify(targetAccountIds),
      JSON.stringify(mediaIds),
      now,
      now,
    ]
  );

  if (mode === 'draft') {
    logActivity(req.session.userId!, 'info', 'DRAFT_SAVED', `Saved draft "${title.trim()}"`);
    const created = queryOne('SELECT * FROM posts WHERE id = ?', [id]);
    res.status(201).json({ post: hydratePost(created) });
    return;
  }

  if (mode === 'schedule') {
    logActivity(
      req.session.userId!,
      'info',
      'POST_SCHEDULED',
      `Scheduled "${title.trim()}" for ${new Date(scheduledAt!).toISOString()} (${timezone})`
    );
    const created = queryOne('SELECT * FROM posts WHERE id = ?', [id]);
    res.status(201).json({ post: hydratePost(created) });
    return;
  }

  // mode === 'now': Execute live Meta Graph API publish immediately
  const execOutcome = await executePostPublication(id);
  const updated = queryOne('SELECT * FROM posts WHERE id = ?', [id]);
  res.status(execOutcome.status === 'published' ? 201 : 502).json({
    post: hydratePost(updated),
    publishOutcome: execOutcome,
  });
});

router.put('/posts/:id', requireAuth, (req: Request, res: Response) => {
  const existing = queryOne<any>('SELECT * FROM posts WHERE id = ? AND user_id = ?', [
    req.params.id,
    req.session.userId!,
  ]);
  if (!existing) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }
  if (existing.status === 'published' || existing.status === 'processing') {
    res.status(400).json({ error: `Cannot edit a post with status "${existing.status}".` });
    return;
  }

  const parsed = updatePostSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message });
    return;
  }

  const nextTitle = parsed.data.title ?? existing.title;
  const nextCaption = parsed.data.caption ?? existing.caption;
  const nextScheduledAt =
    parsed.data.scheduledAt !== undefined
      ? parsed.data.scheduledAt
        ? new Date(parsed.data.scheduledAt).toISOString()
        : null
      : existing.scheduled_at;
  const nextTimezone = parsed.data.timezone ?? existing.timezone;
  const nextTargets = parsed.data.targetAccountIds
    ? JSON.stringify(parsed.data.targetAccountIds)
    : existing.target_account_ids;
  const nextMedia = parsed.data.mediaIds
    ? JSON.stringify(parsed.data.mediaIds)
    : existing.media_ids;
  const nextStatus = parsed.data.status ?? (nextScheduledAt ? 'scheduled' : 'draft');

  runSql(
    `UPDATE posts
     SET title = ?, caption = ?, scheduled_at = ?, timezone = ?, target_account_ids = ?, media_ids = ?, status = ?, error_message = NULL, updated_at = ?
     WHERE id = ?`,
    [
      nextTitle,
      nextCaption,
      nextScheduledAt,
      nextTimezone,
      nextTargets,
      nextMedia,
      nextStatus,
      new Date().toISOString(),
      existing.id,
    ]
  );

  logActivity(req.session.userId!, 'info', 'POST_UPDATED', `Updated post "${nextTitle}"`);
  const updated = queryOne('SELECT * FROM posts WHERE id = ?', [existing.id]);
  res.json({ post: hydratePost(updated) });
});

router.post('/posts/:id/cancel', requireAuth, (req: Request, res: Response) => {
  const existing = queryOne<any>('SELECT * FROM posts WHERE id = ? AND user_id = ?', [
    req.params.id,
    req.session.userId!,
  ]);
  if (!existing) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }

  runSql(
    'UPDATE posts SET status = ?, scheduled_at = NULL, updated_at = ? WHERE id = ?',
    ['draft', new Date().toISOString(), existing.id]
  );
  logActivity(req.session.userId!, 'warning', 'SCHEDULE_CANCELLED', `Cancelled schedule for "${existing.title}" (moved to drafts)`);
  const updated = queryOne('SELECT * FROM posts WHERE id = ?', [existing.id]);
  res.json({ post: hydratePost(updated) });
});

router.post('/posts/:id/retry', requireAuth, async (req: Request, res: Response) => {
  const existing = queryOne<any>('SELECT * FROM posts WHERE id = ? AND user_id = ?', [
    req.params.id,
    req.session.userId!,
  ]);
  if (!existing) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }

  logActivity(req.session.userId!, 'info', 'POST_RETRY', `Retrying publication for "${existing.title}"`);
  const execOutcome = await executePostPublication(existing.id);
  const updated = queryOne('SELECT * FROM posts WHERE id = ?', [existing.id]);
  res.status(execOutcome.status === 'published' ? 200 : 502).json({
    post: hydratePost(updated),
    publishOutcome: execOutcome,
  });
});

router.delete('/posts/:id', requireAuth, (req: Request, res: Response) => {
  const existing = queryOne<any>('SELECT id, title FROM posts WHERE id = ? AND user_id = ?', [
    req.params.id,
    req.session.userId!,
  ]);
  if (!existing) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }

  runSql('DELETE FROM posts WHERE id = ? AND user_id = ?', [existing.id, req.session.userId!]);
  logActivity(req.session.userId!, 'info', 'POST_DELETED', `Deleted post "${existing.title}"`);
  res.json({ success: true });
});

router.get('/dashboard/stats', requireAuth, (req: Request, res: Response) => {
  const userId = req.session.userId!;

  const accountsCount =
    queryOne<{ count: number }>('SELECT COUNT(*) as count FROM social_accounts WHERE user_id = ? AND is_active = 1', [
      userId,
    ])?.count || 0;

  const statusRows = queryAll<{ status: string; count: number }>(
    'SELECT status, COUNT(*) as count FROM posts WHERE user_id = ? GROUP BY status',
    [userId]
  );

  const counts: Record<string, number> = {
    published: 0,
    scheduled: 0,
    draft: 0,
    failed: 0,
    processing: 0,
  };
  for (const r of statusRows) {
    counts[r.status] = Number(r.count);
  }

  const mediaCount =
    queryOne<{ count: number }>('SELECT COUNT(*) as count FROM media_assets WHERE user_id = ?', [userId])?.count || 0;

  const recentActivity = queryAll(
    'SELECT id, level, action, details, created_at FROM activity_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 12',
    [userId]
  );

  // Build 7-day publishing trend series from actual DB rows
  const allPosts = queryAll<{ status: string; created_at: string; published_at: string | null; scheduled_at: string | null }>(
    'SELECT status, created_at, published_at, scheduled_at FROM posts WHERE user_id = ?',
    [userId]
  );

  const dailySeries = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dayKey = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    const published = allPosts.filter((p) => p.status === 'published' && (p.published_at || p.created_at).startsWith(dayKey)).length;
    const scheduled = allPosts.filter((p) => p.status === 'scheduled' && (p.scheduled_at || p.created_at).startsWith(dayKey)).length;
    const failed = allPosts.filter((p) => p.status === 'failed' && p.created_at.startsWith(dayKey)).length;

    dailySeries.push({ date: dayKey, label, published, scheduled, failed });
  }

  res.json({
    kpis: {
      connectedAccounts: Number(accountsCount),
      publishedPosts: counts.published,
      scheduledPosts: counts.scheduled,
      draftPosts: counts.draft,
      failedPosts: counts.failed,
      mediaAssets: Number(mediaCount),
    },
    dailySeries,
    recentActivity,
  });
});

export default router;
