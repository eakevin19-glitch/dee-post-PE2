import fs from 'fs';
import { config, isMetaConfigured } from '../config';

export interface MetaManagedPage {
  id: string;
  name: string;
  category?: string;
  access_token: string;
  picture?: {
    data?: {
      url?: string;
    };
  };
}

export interface MetaPublishResult {
  success: boolean;
  pageId: string;
  pageName: string;
  postId?: string;
  permalink?: string;
  error?: string;
  rawError?: unknown;
}

const GRAPH_BASE = `https://graph.facebook.com/${config.meta.graphVersion}`;

/**
 * Generates the official Facebook Login OAuth 2.0 dialog URL with CSRF state parameter.
 */
export function buildFacebookOAuthUrl(state: string): string {
  if (!isMetaConfigured()) {
    throw new Error('META_APP_ID and META_APP_SECRET must be configured in .env before connecting Facebook.');
  }
  const params = new URLSearchParams({
    client_id: config.meta.appId,
    redirect_uri: config.meta.redirectUri,
    state,
    scope: config.meta.scopes,
    response_type: 'code',
  });
  return `https://www.facebook.com/${config.meta.graphVersion}/dialog/oauth?${params.toString()}`;
}

/**
 * Step 1: Exchange authorization code for a short-lived User Access Token.
 * Step 2: Exchange short-lived token for a Long-Lived User Access Token (~60 days).
 * Note: Page tokens fetched using a Long-Lived User Access Token do not expire unless revoked.
 */
export async function exchangeCodeForLongLivedUserToken(code: string): Promise<{
  accessToken: string;
  expiresIn?: number;
}> {
  const tokenParams = new URLSearchParams({
    client_id: config.meta.appId,
    redirect_uri: config.meta.redirectUri,
    client_secret: config.meta.appSecret,
    code,
  });

  const shortResp = await fetch(`${GRAPH_BASE}/oauth/access_token?${tokenParams.toString()}`);
  const shortData = (await shortResp.json()) as any;

  if (!shortResp.ok || !shortData.access_token) {
    throw new Error(shortData?.error?.message || 'Failed to exchange authorization code with Meta Graph API.');
  }

  // Upgrade to long-lived user access token
  const longParams = new URLSearchParams({
    grant_type: 'fb_exchange_token',
    client_id: config.meta.appId,
    client_secret: config.meta.appSecret,
    fb_exchange_token: shortData.access_token,
  });

  const longResp = await fetch(`${GRAPH_BASE}/oauth/access_token?${longParams.toString()}`);
  const longData = (await longResp.json()) as any;

  if (!longResp.ok || !longData.access_token) {
    // Fallback to short-lived if exchange is restricted by app mode, though standard apps support it
    return {
      accessToken: shortData.access_token,
      expiresIn: shortData.expires_in,
    };
  }

  return {
    accessToken: longData.access_token,
    expiresIn: longData.expires_in,
  };
}

/**
 * Fetches all Facebook Pages the authorized user manages via GET /me/accounts.
 */
export async function fetchManagedFacebookPages(userAccessToken: string): Promise<MetaManagedPage[]> {
  const params = new URLSearchParams({
    fields: 'id,name,category,access_token,picture{url}',
    access_token: userAccessToken,
  });

  const resp = await fetch(`${GRAPH_BASE}/me/accounts?${params.toString()}`);
  const data = (await resp.json()) as any;

  if (!resp.ok) {
    throw new Error(data?.error?.message || 'Failed to fetch managed Facebook Pages from /me/accounts.');
  }

  return Array.isArray(data.data) ? data.data : [];
}

/**
 * Publishes a post to a Facebook Page using official Graph API endpoints:
 * - Text post: POST /{page-id}/feed
 * - Photo post: POST /{page-id}/photos (multipart/form-data)
 * - Video post: POST /{page-id}/videos (multipart/form-data)
 */
export async function publishToFacebookPage(params: {
  pageId: string;
  pageName: string;
  pageAccessToken: string;
  message: string;
  media?: {
    filePath: string;
    mimeType: string;
    mediaType: 'image' | 'video';
    originalName: string;
  } | null;
}): Promise<MetaPublishResult> {
  const { pageId, pageName, pageAccessToken, message, media } = params;

  try {
    // Case A: Photo upload via /{page-id}/photos
    if (media && media.mediaType === 'image') {
      if (!fs.existsSync(media.filePath)) {
        return {
          success: false,
          pageId,
          pageName,
          error: `Media file missing on server: ${media.originalName}`,
        };
      }

      const fileBuffer = fs.readFileSync(media.filePath);
      const blob = new Blob([fileBuffer], { type: media.mimeType });
      const formData = new FormData();
      formData.append('source', blob, media.originalName);
      if (message.trim()) {
        formData.append('caption', message);
      }
      formData.append('published', 'true');
      formData.append('access_token', pageAccessToken);

      const resp = await fetch(`${GRAPH_BASE}/${encodeURIComponent(pageId)}/photos`, {
        method: 'POST',
        body: formData,
      });
      const data = (await resp.json()) as any;

      if (!resp.ok || data.error) {
        return {
          success: false,
          pageId,
          pageName,
          error: data?.error?.message || `Meta Graph API photo upload failed (HTTP ${resp.status})`,
          rawError: data?.error,
        };
      }

      const publishedPostId = data.post_id || data.id;
      return {
        success: true,
        pageId,
        pageName,
        postId: publishedPostId,
        permalink: publishedPostId ? `https://www.facebook.com/${publishedPostId}` : undefined,
      };
    }

    // Case B: Video upload via /{page-id}/videos
    if (media && media.mediaType === 'video') {
      if (!fs.existsSync(media.filePath)) {
        return {
          success: false,
          pageId,
          pageName,
          error: `Video file missing on server: ${media.originalName}`,
        };
      }

      const fileBuffer = fs.readFileSync(media.filePath);
      const blob = new Blob([fileBuffer], { type: media.mimeType });
      const formData = new FormData();
      formData.append('source', blob, media.originalName);
      if (message.trim()) {
        formData.append('description', message);
      }
      formData.append('access_token', pageAccessToken);

      const resp = await fetch(`${GRAPH_BASE}/${encodeURIComponent(pageId)}/videos`, {
        method: 'POST',
        body: formData,
      });
      const data = (await resp.json()) as any;

      if (!resp.ok || data.error) {
        return {
          success: false,
          pageId,
          pageName,
          error: data?.error?.message || `Meta Graph API video upload failed (HTTP ${resp.status})`,
          rawError: data?.error,
        };
      }

      const videoId = data.id;
      return {
        success: true,
        pageId,
        pageName,
        postId: videoId,
        permalink: videoId ? `https://www.facebook.com/${pageId}/videos/${videoId}` : undefined,
      };
    }

    // Case C: Text-only feed post via /{page-id}/feed
    const body = new URLSearchParams({
      message,
      access_token: pageAccessToken,
    });

    const resp = await fetch(`${GRAPH_BASE}/${encodeURIComponent(pageId)}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    const data = (await resp.json()) as any;

    if (!resp.ok || data.error) {
      return {
        success: false,
        pageId,
        pageName,
        error: data?.error?.message || `Meta Graph API feed post failed (HTTP ${resp.status})`,
        rawError: data?.error,
      };
    }

    return {
      success: true,
      pageId,
      pageName,
      postId: data.id,
      permalink: data.id ? `https://www.facebook.com/${data.id}` : undefined,
    };
  } catch (err: any) {
    return {
      success: false,
      pageId,
      pageName,
      error: err?.message || 'Network error communicating with Meta Graph API.',
    };
  }
}
