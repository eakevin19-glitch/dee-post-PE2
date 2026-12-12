# KEVIN OFFICIAL Social Media Scheduler Pro

## Run on Windows
1. Install Node.js 20 or newer: https://nodejs.org/
2. Extract this ZIP.
3. Double-click INSTALL.bat.
4. Edit .env. Set ADMIN_PASSWORD and SESSION_SECRET.
5. Generate a 32-byte encryption key with:
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   Put the result in TOKEN_ENCRYPTION_KEY.
6. Add META_APP_ID and META_APP_SECRET from your Meta Developer app.
7. Double-click START.bat and open http://localhost:5000.

## Facebook connection
Create/configure a Meta app at https://developers.facebook.com/, enable Facebook Login, and register this exact local OAuth callback:
http://localhost:5000/api/facebook/callback

This starter requests pages_show_list, pages_read_engagement and pages_manage_posts. Meta approval, app review, business verification and Page access depend on Meta's current requirements. Update META_GRAPH_VERSION to a currently supported version before production.

## Included
- Responsive dark-purple dashboard
- Server-side login session stored in SQLite
- Facebook OAuth and Page list
- Encrypted Page access tokens
- Image/video uploads
- Text, photo and video Page publishing requests
- Drafts and scheduled publishing
- Publishing result history

## Important limitations
Only Facebook Page publishing is implemented. Instagram, TikTok, YouTube, LinkedIn and X are interface placeholders, not connected integrations. Scheduled jobs run while this server process is online. This starter uses a local JSON data store and local file uploads; for public production use HTTPS, a durable database/queue, backups, monitoring and a process manager. Verify current Meta API versions, permissions and supported publishing formats before deployment.
