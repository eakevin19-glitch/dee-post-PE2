import { queryAll, queryOne, runSql, logActivity } from '../db/database';
import { decryptSecret } from '../utils/crypto';
import { publishToFacebookPage, MetaPublishResult } from './metaGraphService';

interface PostRow {
  id: string;
  user_id: string;
  title: string;
  caption: string;
  status: string;
  scheduled_at: string | null;
  timezone: string;
  target_account_ids: string;
  media_ids: string;
}

interface SocialAccountRow {
  id: string;
  user_id: string;
  platform: string;
  account_id: string;
  account_name: string;
  encrypted_access_token: string;
  is_active: number;
}

interface MediaRow {
  id: string;
  storage_path: string;
  mime_type: string;
  media_type: 'image' | 'video';
  original_name: string;
}

let workerTimer: NodeJS.Timeout | null = null;
let isPolling = false;

export async function executePostPublication(postId: string): Promise<{
  status: 'published' | 'failed';
  results: MetaPublishResult[];
  errorMessage: string | null;
}> {
  const post = queryOne<PostRow>('SELECT * FROM posts WHERE id = ?', [postId]);
  if (!post) {
    throw new Error('Post not found');
  }

  // Mark as processing to prevent duplicate execution
  runSql('UPDATE posts SET status = ?, updated_at = ? WHERE id = ?', [
    'processing',
    new Date().toISOString(),
    post.id,
  ]);

  const targetIds: string[] = JSON.parse(post.target_account_ids || '[]');
  const mediaIds: string[] = JSON.parse(post.media_ids || '[]');

  if (targetIds.length === 0) {
    const errMsg = 'No connected social media accounts were selected for this post.';
    runSql(
      'UPDATE posts SET status = ?, error_message = ?, updated_at = ? WHERE id = ?',
      ['failed', errMsg, new Date().toISOString(), post.id]
    );
    logActivity(post.user_id, 'error', 'POST_FAILED', `Post "${post.title}" failed: ${errMsg}`);
    return { status: 'failed', results: [], errorMessage: errMsg };
  }

  // Resolve primary attached media (if any)
  let attachedMedia: MediaRow | null = null;
  if (mediaIds.length > 0) {
    attachedMedia = queryOne<MediaRow>('SELECT * FROM media_assets WHERE id = ? AND user_id = ?', [
      mediaIds[0],
      post.user_id,
    ]);
  }

  const results: MetaPublishResult[] = [];

  for (const accId of targetIds) {
    const account = queryOne<SocialAccountRow>(
      'SELECT * FROM social_accounts WHERE id = ? AND user_id = ? AND is_active = 1',
      [accId, post.user_id]
    );

    if (!account) {
      results.push({
        success: false,
        pageId: accId,
        pageName: 'Disconnected Account',
        error: 'Connected account not found or was disconnected.',
      });
      continue;
    }

    if (account.platform !== 'facebook') {
      results.push({
        success: false,
        pageId: account.account_id,
        pageName: account.account_name,
        error: `Official publishing API for ${account.platform} is not yet activated.`,
      });
      continue;
    }

    let pageToken: string;
    try {
      pageToken = decryptSecret(account.encrypted_access_token);
    } catch {
      results.push({
        success: false,
        pageId: account.account_id,
        pageName: account.account_name,
        error: 'Failed to decrypt stored Page Access Token. Please reconnect Facebook.',
      });
      continue;
    }

    const res = await publishToFacebookPage({
      pageId: account.account_id,
      pageName: account.account_name,
      pageAccessToken: pageToken,
      message: post.caption,
      media: attachedMedia
        ? {
            filePath: attachedMedia.storage_path,
            mimeType: attachedMedia.mime_type,
            mediaType: attachedMedia.media_type,
            originalName: attachedMedia.original_name,
          }
        : null,
    });

    results.push(res);
  }

  const allSucceeded = results.length > 0 && results.every((r) => r.success);
  const failedItems = results.filter((r) => !r.success);
  const errorSummary =
    failedItems.length > 0
      ? failedItems.map((f) => `${f.pageName}: ${f.error}`).join(' | ')
      : null;

  const finalStatus = allSucceeded ? 'published' : 'failed';
  const now = new Date().toISOString();

  runSql(
    `UPDATE posts
     SET status = ?, publish_results = ?, error_message = ?, published_at = ?, updated_at = ?
     WHERE id = ?`,
    [
      finalStatus,
      JSON.stringify(results),
      errorSummary,
      allSucceeded ? now : null,
      now,
      post.id,
    ]
  );

  if (allSucceeded) {
    logActivity(
      post.user_id,
      'success',
      'POST_PUBLISHED',
      `Published "${post.title}" to ${results.map((r) => r.pageName).join(', ')}.`
    );
  } else {
    logActivity(
      post.user_id,
      'error',
      'POST_FAILED',
      `Failed publishing "${post.title}": ${errorSummary}`
    );
  }

  return {
    status: finalStatus,
    results,
    errorMessage: errorSummary,
  };
}

export async function processDueScheduledPosts(): Promise<void> {
  if (isPolling) return;
  isPolling = true;
  try {
    const nowIso = new Date().toISOString();
    const duePosts = queryAll<PostRow>(
      `SELECT * FROM posts
       WHERE status = 'scheduled' AND scheduled_at IS NOT NULL AND scheduled_at <= ?
       ORDER BY scheduled_at ASC`,
      [nowIso]
    );

    for (const post of duePosts) {
      console.log(`[Scheduler] Executing due scheduled post: ${post.id} ("${post.title}")`);
      await executePostPublication(post.id);
    }
  } catch (err) {
    console.error('[Scheduler Worker Error]', err);
  } finally {
    isPolling = false;
  }
}

export function startSchedulerWorker(intervalMs = 15000): void {
  if (workerTimer) return;
  console.log(`[Scheduler] Background queue worker started (polling every ${intervalMs / 1000}s)`);
  processDueScheduledPosts();
  workerTimer = setInterval(processDueScheduledPosts, intervalMs);
}
