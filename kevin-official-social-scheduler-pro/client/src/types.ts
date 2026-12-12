export type NavSection =
  | 'dashboard'
  | 'calendar'
  | 'accounts'
  | 'composer'
  | 'media'
  | 'messages'
  | 'automation'
  | 'analytics'
  | 'settings';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  timezone: string;
}

export interface ConnectedAccount {
  id: string;
  platform: 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'linkedin' | 'x';
  account_id: string;
  account_name: string;
  category?: string;
  picture_url?: string | null;
  scopes?: string;
  is_active: number;
  connected_at: string;
  updated_at: string;
}

export interface PlatformCatalogItem {
  id: 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'linkedin' | 'x';
  name: string;
  apiImplemented: boolean;
  apiVersion?: string;
  statusNote?: string;
  supportsText?: boolean;
  supportsImage?: boolean;
  supportsVideo?: boolean;
  maxChars: number;
}

export interface MediaAsset {
  id: string;
  filename: string;
  original_name: string;
  mime_type: string;
  media_type: 'image' | 'video';
  size_bytes: number;
  public_url: string;
  created_at: string;
}

export interface PublishResultItem {
  success: boolean;
  pageId: string;
  pageName: string;
  postId?: string;
  permalink?: string;
  error?: string;
}

export interface PostItem {
  id: string;
  title: string;
  caption: string;
  status: 'draft' | 'scheduled' | 'processing' | 'published' | 'failed';
  scheduled_at: string | null;
  timezone: string;
  target_account_ids: string[];
  media_ids: string[];
  publish_results: PublishResultItem[];
  error_message: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  kpis: {
    connectedAccounts: number;
    publishedPosts: number;
    scheduledPosts: number;
    draftPosts: number;
    failedPosts: number;
    mediaAssets: number;
  };
  dailySeries: Array<{
    date: string;
    label: string;
    published: number;
    scheduled: number;
    failed: number;
  }>;
  recentActivity: Array<{
    id: string;
    level: 'info' | 'success' | 'warning' | 'error';
    action: string;
    details: string;
    created_at: string;
  }>;
}
