import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from '../middleware/auth';
import { config } from '../config';
import { queryAll, queryOne, runSql, logActivity } from '../db/database';

const router = Router();

if (!fs.existsSync(config.uploadDir)) {
  fs.mkdirSync(config.uploadDir, { recursive: true });
}

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/quicktime', 'video/webm']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, config.uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: config.maxUploadSizeBytes,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIMES.has(file.mimetype) || ALLOWED_VIDEO_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file format (${file.mimetype}). Allowed: JPG, PNG, WEBP, GIF, MP4, MOV, WEBM.`));
    }
  },
});

router.get('/', requireAuth, (req: Request, res: Response) => {
  const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const typeFilter = typeof req.query.type === 'string' ? req.query.type : 'all';

  let sql = 'SELECT id, filename, original_name, mime_type, media_type, size_bytes, public_url, created_at FROM media_assets WHERE user_id = ?';
  const params: unknown[] = [req.session.userId!];

  if (typeFilter === 'image' || typeFilter === 'video') {
    sql += ' AND media_type = ?';
    params.push(typeFilter);
  }
  if (search) {
    sql += ' AND LOWER(original_name) LIKE ?';
    params.push(`%${search}%`);
  }

  sql += ' ORDER BY created_at DESC';
  const items = queryAll(sql, params);
  res.json({
    media: items,
    maxUploadSizeMb: Math.round(config.maxUploadSizeBytes / (1024 * 1024)),
  });
});

router.post('/upload', requireAuth, (req: Request, res: Response) => {
  upload.single('file')(req, res, (err: any) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        const maxMb = Math.round(config.maxUploadSizeBytes / (1024 * 1024));
        res.status(413).json({ error: `File exceeds maximum upload limit of ${maxMb} MB.` });
        return;
      }
      res.status(400).json({ error: err.message || 'File upload failed.' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: 'No media file received.' });
      return;
    }

    const mediaType = ALLOWED_VIDEO_MIMES.has(req.file.mimetype) ? 'video' : 'image';
    const id = uuidv4();
    const publicUrl = `/uploads/${req.file.filename}`;
    const now = new Date().toISOString();

    runSql(
      `INSERT INTO media_assets (id, user_id, filename, original_name, mime_type, media_type, size_bytes, storage_path, public_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        req.session.userId!,
        req.file.filename,
        req.file.originalname,
        req.file.mimetype,
        mediaType,
        req.file.size,
        req.file.path,
        publicUrl,
        now,
      ]
    );

    logActivity(
      req.session.userId!,
      'info',
      'MEDIA_UPLOADED',
      `Uploaded ${mediaType} "${req.file.originalname}" (${(req.file.size / (1024 * 1024)).toFixed(2)} MB)`
    );

    res.status(201).json({
      media: {
        id,
        filename: req.file.filename,
        original_name: req.file.originalname,
        mime_type: req.file.mimetype,
        media_type: mediaType,
        size_bytes: req.file.size,
        public_url: publicUrl,
        created_at: now,
      },
    });
  });
});

router.delete('/:id', requireAuth, (req: Request, res: Response) => {
  const item = queryOne<{ id: string; storage_path: string; original_name: string }>(
    'SELECT id, storage_path, original_name FROM media_assets WHERE id = ? AND user_id = ?',
    [req.params.id, req.session.userId!]
  );

  if (!item) {
    res.status(404).json({ error: 'Media item not found.' });
    return;
  }

  try {
    if (fs.existsSync(item.storage_path)) {
      fs.unlinkSync(item.storage_path);
    }
  } catch (e) {
    console.warn('[Media Delete] Failed unlinking file:', e);
  }

  runSql('DELETE FROM media_assets WHERE id = ? AND user_id = ?', [req.params.id, req.session.userId!]);
  logActivity(req.session.userId!, 'info', 'MEDIA_DELETED', `Deleted media "${item.original_name}"`);
  res.json({ success: true });
});

export default router;
