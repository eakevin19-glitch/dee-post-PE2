# KEVIN OFFICIAL – SOCIAL MEDIA SCHEDULER PRO

A full-stack, production-ready social media management and scheduling platform featuring a dark navy & violet executive interface, encrypted token vault, background job scheduler, media library, and **official Meta Graph API v21.0 Facebook Page publishing**.

---

## 1. Meta Developer Setup & Official Permissions Guide (Required for Facebook Publishing)

This application strictly uses the **official Meta Graph API (`v21.0`)**. It never fakes publishing or uses browser automation. To publish real posts (text, photos, and videos) to Facebook Pages you manage, complete these steps:

### Step 1: Create a Meta Developer App
1. Go to [Meta for Developers](https://developers.facebook.com/) and log in.
2. Click **My Apps** → **Create App**.
3. Select **Other** → **Business** (or **Manage integrations for your business**).
4. Enter an App Name (e.g., `Kevin Official Scheduler Pro`) and contact email.

### Step 2: Configure Facebook Login for Business
1. Inside your App Dashboard, click **Add Product** → **Facebook Login for Business** → **Set Up**.
2. Go to **Facebook Login for Business** → **Settings**.
3. Under **Valid OAuth Redirect URIs**, add:
   ```text
   http://localhost:5000/api/oauth/facebook/callback
   ```
   *(For production HTTPS domains, add `https://yourdomain.com/api/oauth/facebook/callback`)*
4. Save changes.

### Step 3: Copy App Credentials into `.env`
1. Go to **App Settings** → **Basic**.
2. Copy **App ID** into `META_APP_ID` in your `.env` file.
3. Click **Show** next to **App Secret** and copy it into `META_APP_SECRET` in your `.env` file.

### Step 4: Required Permissions & App Review Notes
The OAuth flow requests the official Facebook Page publishing scopes:
- `pages_show_list` — Lists the Facebook Pages managed by the authenticated user (`/me/accounts`).
- `pages_read_engagement` — Reads Page metadata and post engagement status.
- `pages_manage_posts` — Publishes text (`/{page-id}/feed`), photos (`/{page-id}/photos`), and videos (`/{page-id}/videos`) using the Page Access Token.
- `business_management` — Required if your Pages are owned inside a Meta Business Portfolio.

**Development vs. Live Mode:**
- **Development Mode:** Works immediately without Meta App Review for any Facebook account listed under **App Roles → Roles** (Administrators, Developers, Testers) on Pages you own/manage.
- **Live Mode (Public SaaS Users):** To allow external Facebook users outside your App Roles to connect their Pages, submit `pages_show_list`, `pages_read_engagement`, and `pages_manage_posts` for **Meta App Review** with screencasts demonstrating the OAuth flow and post composer.

---

## 2. Quick Start (Windows)

1. Double-click **`INSTALL.bat`** to install root, server, and client dependencies and create `.env`.
2. Open **`.env`** in Notepad or VS Code and set `META_APP_ID` and `META_APP_SECRET` (plus change `SESSION_SECRET` and `ADMIN_PASSWORD` for production).
3. Double-click **`START.bat`** to start both the Express API (`http://localhost:5000`) and React Vite UI (`http://localhost:5173`).
4. Sign in with the default credentials from `.env`:
   - **Email:** `admin@kevinofficial.local`
   - **Password:** `ChangeMeStrongPassword123!`

---

## 3. Manual Setup (macOS / Linux / Windows Terminal)

```bash
cp .env.example .env
npm run install:all
npm run dev
```

---

## 4. Architecture & Security Highlights

- **AES-256-GCM Token Vault:** Facebook User Access Tokens and Page Access Tokens are encrypted at rest in SQLite/PostgreSQL using `TOKEN_ENCRYPTION_KEY` and never transmitted to the frontend browser.
- **OAuth CSRF Protection:** Every OAuth authorization redirect generates a cryptographically random `state` token bound to the authenticated session and verified on callback.
- **Persistent Scheduler Worker:** A server-side background worker polls the database every 15 seconds with atomic job locking (`status = 'processing'`) so scheduled posts execute reliably even across browser restarts, supporting timezone offsets, retries, edits, and cancellations.
- **Honest Platform Status:** Instagram, TikTok, YouTube, LinkedIn, and X (Twitter) appear in the platform selector with explicit `API Integration Pending` badges and cannot be selected for fake publishing until their official OAuth & publishing modules are configured.

---

## 5. REST API Reference

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Authenticate admin/user and create HTTP-only session cookie |
| `POST` | `/api/auth/logout` | Session | Destroy active session |
| `GET` | `/api/auth/me` | Session | Get current user profile & Meta configuration status |
| `GET` | `/api/oauth/facebook/url` | Session | Generate Meta OAuth URL with CSRF `state` |
| `GET` | `/api/oauth/facebook/callback` | Session | Exchange OAuth code for long-lived user & Page tokens |
| `GET` | `/api/accounts` | Session | List connected Facebook Pages & platform integration states |
| `DELETE` | `/api/accounts/:id` | Session | Disconnect & revoke stored Page token |
| `GET` | `/api/media` | Session | List/search uploaded images and videos |
| `POST` | `/api/media/upload` | Session | Upload validated media file (`multipart/form-data`) |
| `DELETE` | `/api/media/:id` | Session | Delete media record and file from disk |
| `GET` | `/api/posts` | Session | List all posts (filter by `status`, `from`, `to`) |
| `POST` | `/api/posts` | Session | Create draft, publish immediately, or schedule post |
| `PUT` | `/api/posts/:id` | Session | Edit scheduled or draft post |
| `POST` | `/api/posts/:id/retry` | Session | Retry a failed post immediately |
| `POST` | `/api/posts/:id/cancel` | Session | Cancel a scheduled post back to draft |
| `DELETE` | `/api/posts/:id` | Session | Delete post record |
| `GET` | `/api/dashboard/stats` | Session | Aggregated KPI counts, 7-day chart series, and audit logs |
