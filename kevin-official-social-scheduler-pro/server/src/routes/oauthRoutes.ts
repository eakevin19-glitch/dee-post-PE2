import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from '../middleware/auth';
import { config, isMetaConfigured } from '../config';
import {
  buildFacebookOAuthUrl,
  exchangeCodeForLongLivedUserToken,
  fetchManagedFacebookPages,
} from '../services/metaGraphService';
import { encryptSecret } from '../utils/crypto';
import { queryAll, queryOne, runSql, logActivity } from '../db/database';

const router = Router();

// Generate official Facebook OAuth authorization URL with CSRF state
router.get('/oauth/facebook/url', requireAuth, (req: Request, res: Response) => {
  if (!isMetaConfigured()) {
    res.status(400).json({
      error: 'Meta Graph API credentials are not configured yet.',
      setupRequired: true,
      instructions: 'Add META_APP_ID and META_APP_SECRET to your .env file and restart the server.',
    });
    return;
  }

  const state = crypto.randomBytes(24).toString('hex');
  req.session.oauthState = state;
  req.session.save(() => {
    const authUrl = buildFacebookOAuthUrl(state);
    res.json({ authUrl });
  });
});

// Official Meta OAuth Redirect Callback
router.get('/oauth/facebook/callback', async (req: Request, res: Response) => {
  const clientRedirectBase = `${config.clientUrl}/accounts`;

  try {
    if (!req.session || !req.session.userId) {
      res.redirect(`${config.clientUrl}/?oauth_error=${encodeURIComponent('Session expired. Please log in again.')}`);
      return;
    }

    const { code, state, error, error_description } = req.query as Record<string, string>;

    if (error) {
      logActivity(req.session.userId, 'warning', 'FB_OAUTH_DENIED', error_description || error);
      res.redirect(`${clientRedirectBase}?oauth_error=${encodeURIComponent(error_description || error)}`);
      return;
    }

    if (!state || !req.session.oauthState || state !== req.session.oauthState) {
      logActivity(req.session.userId, 'error', 'FB_OAUTH_CSRF', 'OAuth state mismatch rejected.');
      res.redirect(`${clientRedirectBase}?oauth_error=${encodeURIComponent('Invalid OAuth state token (CSRF check failed).')}`);
      return;
    }

    // Clear used state
    req.session.oauthState = undefined;

    if (!code) {
      res.redirect(`${clientRedirectBase}?oauth_error=${encodeURIComponent('Missing authorization code from Facebook.')}`);
      return;
    }

    const { accessToken } = await exchangeCodeForLongLivedUserToken(code);
    const pages = await fetchManagedFacebookPages(accessToken);

    if (pages.length === 0) {
      logActivity(
        req.session.userId,
        'warning',
        'FB_NO_PAGES',
        'Facebook login succeeded, but no managed Facebook Pages were returned by /me/accounts.'
      );
      res.redirect(
        `${clientRedirectBase}?oauth_error=${encodeURIComponent(
          'No managed Facebook Pages found on this account. Ensure you have Page admin/editor access and granted pages_show_list.'
        )}`
      );
      return;
    }

    const now = new Date().toISOString();
    for (const page of pages) {
      const encryptedPageToken = encryptSecret(page.access_token);
      const pictureUrl = page.picture?.data?.url || null;
      const existing = queryOne<{ id: string }>(
        'SELECT id FROM social_accounts WHERE user_id = ? AND platform = ? AND account_id = ?',
        [req.session.userId, 'facebook', page.id]
      );

      if (existing) {
        runSql(
          `UPDATE social_accounts
           SET account_name = ?, category = ?, picture_url = ?, encrypted_access_token = ?,
               scopes = ?, is_active = 1, updated_at = ?
           WHERE id = ?`,
          [page.name, page.category || 'Facebook Page', pictureUrl, encryptedPageToken, config.meta.scopes, now, existing.id]
        );
      } else {
        runSql(
          `INSERT INTO social_accounts
           (id, user_id, platform, account_id, account_name, category, picture_url, encrypted_access_token, scopes, is_active, connected_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
          [
            uuidv4(),
            req.session.userId,
            'facebook',
            page.id,
            page.name,
            page.category || 'Facebook Page',
            pictureUrl,
            encryptedPageToken,
            config.meta.scopes,
            now,
            now,
          ]
        );
      }
    }

    logActivity(
      req.session.userId,
      'success',
      'FB_PAGES_CONNECTED',
      `Connected ${pages.length} Facebook Page(s): ${pages.map((p) => p.name).join(', ')}`
    );

    res.redirect(`${clientRedirectBase}?oauth_success=${encodeURIComponent(`Connected ${pages.length} Facebook Page(s)!`)}`);
  } catch (err: any) {
    if (req.session?.userId) {
      logActivity(req.session.userId, 'error', 'FB_OAUTH_ERROR', err?.message || 'OAuth callback failure');
    }
    res.redirect(`${clientRedirectBase}?oauth_error=${encodeURIComponent(err?.message || 'Facebook connection failed.')}`);
  }
});

// List connected accounts (NEVER returns encrypted_access_token)
router.get('/accounts', requireAuth, (req: Request, res: Response) => {
  const accounts = queryAll(
    `SELECT id, platform, account_id, account_name, category, picture_url, scopes, is_active, connected_at, updated_at
     FROM social_accounts
     WHERE user_id = ? AND is_active = 1
     ORDER BY connected_at DESC`,
    [req.session.userId!]
  );

  res.json({
    accounts,
    metaConfigured: isMetaConfigured(),
    platformCatalog: [
      {
        id: 'facebook',
        name: 'Facebook Pages',
        apiImplemented: true,
        apiVersion: `Meta Graph API ${config.meta.graphVersion}`,
        supportsText: true,
        supportsImage: true,
        supportsVideo: true,
        maxChars: 63206,
      },
      {
        id: 'instagram',
        name: 'Instagram Business',
        apiImplemented: false,
        statusNote: 'Requires Meta Instagram Graph API + linked IG Business Account setup',
        maxChars: 2200,
      },
      {
        id: 'tiktok',
        name: 'TikTok Business',
        apiImplemented: false,
        statusNote: 'Requires TikTok Content Posting API app approval',
        maxChars: 2200,
      },
      {
        id: 'youtube',
        name: 'YouTube Channel',
        apiImplemented: false,
        statusNote: 'Requires Google OAuth 2.0 & YouTube Data API v3 quota',
        maxChars: 5000,
      },
      {
        id: 'linkedin',
        name: 'LinkedIn Pages',
        apiImplemented: false,
        statusNote: 'Requires LinkedIn Community Management API approval',
        maxChars: 3000,
      },
      {
        id: 'x',
        name: 'X (Twitter)',
        apiImplemented: false,
        statusNote: 'Requires X API v2 OAuth 2.0 PKCE credentials',
        maxChars: 280,
      },
    ],
  });
});

// Disconnect an account and purge its encrypted token
router.delete('/accounts/:id', requireAuth, (req: Request, res: Response) => {
  const acc = queryOne<{ id: string; account_name: string }>(
    'SELECT id, account_name FROM social_accounts WHERE id = ? AND user_id = ?',
    [req.params.id, req.session.userId!]
  );
  if (!acc) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  runSql('DELETE FROM social_accounts WHERE id = ? AND user_id = ?', [req.params.id, req.session.userId!]);
  logActivity(req.session.userId!, 'info', 'ACCOUNT_DISCONNECTED', `Disconnected Page "${acc.account_name}" and purged token.`);
  res.json({ success: true });
});

export default router;
