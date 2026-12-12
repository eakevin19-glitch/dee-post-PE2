import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  serverUrl: process.env.SERVER_URL || 'http://localhost:5000',
  sessionSecret: process.env.SESSION_SECRET || 'dev-insecure-session-secret-change-me',
  tokenEncryptionKey: process.env.TOKEN_ENCRYPTION_KEY || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@kevinofficial.local',
  adminPassword: process.env.ADMIN_PASSWORD || 'ChangeMeStrongPassword123!',
  adminName: process.env.ADMIN_NAME || 'Kevin Official',
  sqlitePath: path.resolve(__dirname, '../../', process.env.SQLITE_PATH || './server/data/scheduler.sqlite'),
  uploadDir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || './server/uploads'),
  maxUploadSizeBytes: (parseInt(process.env.MAX_UPLOAD_SIZE_MB || '50', 10)) * 1024 * 1024,
  meta: {
    graphVersion: process.env.META_GRAPH_VERSION || 'v21.0',
    appId: (process.env.META_APP_ID || '').trim(),
    appSecret: (process.env.META_APP_SECRET || '').trim(),
    redirectUri: process.env.META_REDIRECT_URI || 'http://localhost:5000/api/oauth/facebook/callback',
    scopes: process.env.META_SCOPES || 'pages_show_list,pages_read_engagement,pages_manage_posts,business_management',
  }
};

export function isMetaConfigured(): boolean {
  return Boolean(
    config.meta.appId &&
    config.meta.appSecret &&
    !config.meta.appId.includes('your_meta_app_id') &&
    !config.meta.appSecret.includes('your_meta_app_secret')
  );
}
