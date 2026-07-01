# Google Drive Organizer

Automatically organizes your Google Drive files into folders based on keywords you define. Files you own are moved; files shared with you get a shortcut placed in the right folder.

**No account needed. Runs entirely on your own machine.**

---

## What it looks like

1. Sign in with Google
2. Set keyword → folder rules (e.g. `invoice, bill` → `Finance`)
3. Preview exactly what will move before anything happens
4. Click **Organise** — done

---

## Setup (takes ~10 minutes)

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/google-drive-organizer.git
cd google-drive-organizer
```

### 2. Create a Google Cloud project

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and create a new project.
2. Go to **APIs & Services → Library**, search for **Google Drive API** and click **Enable**.
3. Go to **APIs & Services → OAuth consent screen**:
   - Choose **External**
   - Fill in App name (e.g. "Drive Organizer"), your email
   - Add your email under **Test users**
   - Save
4. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**
   - Add Authorized redirect URI: `http://localhost:3001/auth/callback`
   - Click Create — copy the **Client ID** and **Client Secret**

### 3. Configure environment variables

```bash
cd backend
cp .env.example .env
```

Edit `.env` and fill in your values:

```
GOOGLE_CLIENT_ID=your_client_id_here
GOOGLE_CLIENT_SECRET=your_client_secret_here
SESSION_SECRET=any_random_string_here
```

### 4. Install dependencies & run

Open **two terminals**:

**Terminal 1 — Backend:**
```bash
cd backend
npm install
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## How it works

- **Keyword rules** — you define pairs like `invoice, bill, receipt` → `Finance`. Any file whose name contains one of those keywords gets moved to that folder.
- **Priority** — rules are checked top-to-bottom. The first match wins.
- **Dry run** — you always see a full preview before anything moves.
- **Shared files** — files you don't own can't be moved, so a shortcut is created in the target folder instead (same as "Add shortcut to Drive" in the Drive UI).
- **Your data** — refresh tokens are stored locally in `organizer.db` (SQLite). Nothing leaves your machine.

---

## Customising rules

The default rules are a general starting point. You can:
- Edit them in the UI before each run
- Change the defaults in `backend/src/organizer.ts` under `DEFAULT_RULES`

---

## Tech stack

- **Backend**: Node.js, Express, TypeScript, SQLite (better-sqlite3), Google Drive API v3
- **Frontend**: React, TypeScript

---

## License

MIT
