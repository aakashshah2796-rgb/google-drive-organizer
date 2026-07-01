import { Router } from 'express';
import { google } from 'googleapis';
import { upsertUser } from './db';

const SCOPES = ['https://www.googleapis.com/auth/drive', 'https://www.googleapis.com/auth/userinfo.email'];

export function makeOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.REDIRECT_URI || 'http://localhost:3001/auth/callback'
  );
}

const router = Router();

router.get('/auth/google', (_req, res) => {
  const url = makeOAuth2Client().generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: SCOPES,
  });
  res.redirect(url);
});

router.get('/auth/callback', async (req, res) => {
  const { code } = req.query as { code: string };
  try {
    const oauth2Client = makeOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const { data: profile } = await oauth2.userinfo.get();

    upsertUser(profile.id!, profile.email!, tokens.refresh_token!);

    (req.session as any).userId = profile.id;
    res.redirect(process.env.FRONTEND_URL || 'http://localhost:3000');
  } catch (err) {
    console.error(err);
    res.status(500).send('Authentication failed');
  }
});

router.get('/auth/me', (req, res) => {
  const userId = (req.session as any).userId;
  if (!userId) return res.json({ user: null });
  res.json({ user: { id: userId } });
});

router.post('/auth/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

export default router;
