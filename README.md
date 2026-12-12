# KEVIN OFFICIAL – SOCIAL MEDIA SCHEDULER PRO

Responsive social publishing workspace. Facebook Page publishing is implemented through Meta Graph API; other platform cards are marked as not connected until their official integrations are configured.

## Requirements
- Node.js 20+
- Windows 10/11, macOS or Linux
- A Meta Developer app and Facebook user with permission to create content on the target Page (only needed for real Facebook publishing)

## Windows quick start
1. Extract the ZIP into a writable folder.
2. Install Node.js 20 or newer: https://nodejs.org/
3. Double-click `INSTALL.bat`.
4. Open `.env` in Notepad.
5. Set `ADMIN_PASSWORD` to your private password. Username defaults to `deeden`.
6. Generate secrets:
   - Session secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
   - Token key: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   Paste the first into `SESSION_SECRET`, the second into `TOKEN_ENCRYPTION_KEY`.
7. Double-click `START.bat`.
8. Open http://localhost:5000

For local use the app serves the compiled React client through Express after build. During development, use `npm run dev` and open http://localhost:5173.

## Meta setup
1. Create an app at https://developers.facebook.com/.
2. Add Facebook Login and configure the valid OAuth redirect URI to exactly match `META_REDIRECT_URI`.
3. Set `META_APP_ID` and `META_APP_SECRET` in `.env`.
4. In Meta App settings, add your app domains and valid OAuth redirect URI. For public production, use HTTPS and your real domain.
5. Request the Page permissions needed for Page discovery and publishing: `pages_show_list`, `pages_read_engagement`, and `pages_manage_posts`.
6. The Facebook user must have the Page task that allows creating content (for example, CREATE_CONTENT).
7. App mode, roles, App Review, business verification and Advanced Access requirements are controlled by Meta and can vary by app/account. Complete the current review requirements in Meta Developer Dashboard before serving users outside app roles.

The app uses the official Graph API OAuth and Page endpoints. It never fabricates success: a post is marked published only after Meta returns a successful post identifier. API errors are stored and shown.

## Features
- Dashboard metrics and recent publishing activity
- Responsive sidebar and mobile layout
- Facebook OAuth, managed Page list and disconnect
- Multi-Page selection
- Text, photo and video Page publishing
- Drafts, schedule queue, cancel, edit scheduled drafts and retry failed posts
- Persistent SQLite database and server-side scheduler
- Media library with type/size checks
- Encrypted-at-rest Page access tokens
- Session authentication, CSRF protection for mutating API calls, rate limiting, Helmet headers and input validation

## Notes / production deployment
- Scheduler runs in the Node server process; keep the process running. For multi-instance production, move scheduling to a dedicated worker/queue and use PostgreSQL.
- Local upload storage is for development. Use private object storage and malware scanning for public production.
- Set `NODE_ENV=production`, HTTPS, a strong unique `SESSION_SECRET`, a 64-hex-character `TOKEN_ENCRYPTION_KEY`, and secure reverse-proxy cookie settings before deployment.
- Back up `server/data/app.sqlite` and the upload directory.
- Instagram, TikTok, YouTube, LinkedIn, X, Messages, and Analytics deep integrations are not implemented in this release. The UI labels these as unavailable rather than pretending to connect.
- Scheduled jobs are sent to Meta at their due time by this server scheduler. Meta API availability and account eligibility still apply.

## API overview
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/auth/facebook`, `GET /api/auth/facebook/callback`
- `GET /api/pages`, `DELETE /api/pages/:id`
- `GET/POST /api/posts`, `PATCH/DELETE /api/posts/:id`, `POST /api/posts/:id/retry`
- `GET/POST /api/media`, `DELETE /api/media/:id`
- `GET /api/dashboard`
