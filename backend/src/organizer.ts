import { google, drive_v3 } from 'googleapis';
import { makeOAuth2Client } from './auth';
import { getUser } from './db';

const FOLDER_MIME = 'application/vnd.google-apps.folder';
const SKIP_MIMES = new Set([
  'application/vnd.google-apps.shortcut',
  'application/vnd.google-apps.third_party_shortcut',
  'application/vnd.google-apps.form',
]);

export interface Rule {
  keywords: string[];
  folder: string;
}

export const DEFAULT_RULES: Rule[] = [
  { keywords: ['invoice', 'bill', 'receipt', 'payment'], folder: 'Finance' },
  { keywords: ['contract', 'agreement', 'nda', 'mou', 'sow', 'scope of work'], folder: 'Legal' },
  { keywords: ['resume', 'cv', 'job description', 'jd -', 'hiring', 'induction'], folder: 'HR' },
  { keywords: ['menu'], folder: 'Menus' },
  { keywords: ['brand', 'logo', 'brand book', 'brand guidelines'], folder: 'Branding' },
  { keywords: ['marketing', 'social media', 'ads', 'campaign', 'influencer'], folder: 'Marketing' },
  { keywords: ['report', 'sales', 'revenue', 'performance', 'weekly'], folder: 'Reports' },
  { keywords: ['sop', 'checklist', 'procedure', 'training'], folder: 'SOPs' },
  { keywords: ['website', 'sitemap', 'web '], folder: 'Website' },
  { keywords: ['meeting', 'mom ', 'notes'], folder: 'Meeting Notes' },
];

export interface PlannedMove {
  fileId: string;
  name: string;
  mimeType: string;
  targetFolderName: string;
  reason: string;
}

export interface OrganizePlan {
  moves: PlannedMove[];
  newFoldersToCreate: string[];
  totalScanned: number;
}

function getDriveClient(userId: string) {
  const user = getUser(userId);
  if (!user) throw new Error('User not found');
  const oauth2Client = makeOAuth2Client();
  oauth2Client.setCredentials({ refresh_token: user.refresh_token });
  return google.drive({ version: 'v3', auth: oauth2Client });
}

async function listAllFiles(drive: drive_v3.Drive): Promise<drive_v3.Schema$File[]> {
  const files: drive_v3.Schema$File[] = [];
  let pageToken: string | undefined;
  do {
    const res = await drive.files.list({
      q: 'trashed = false',
      fields: 'nextPageToken, files(id, name, mimeType, parents, ownedByMe, md5Checksum, size)',
      pageSize: 1000,
      pageToken,
      spaces: 'drive',
    });
    files.push(...(res.data.files ?? []));
    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);
  return files;
}

function matchRule(name: string, rules: Rule[]): string | undefined {
  const lower = name.toLowerCase();
  for (const rule of rules) {
    if (rule.keywords.some((kw) => lower.includes(kw.toLowerCase()))) return rule.folder;
  }
  return undefined;
}

export async function buildPlan(userId: string, rules: Rule[]): Promise<OrganizePlan> {
  const drive = getDriveClient(userId);
  const files = await listAllFiles(drive);

  const folderNames = new Set(
    files.filter((f) => f.mimeType === FOLDER_MIME && f.name).map((f) => f.name!)
  );
  const moves: PlannedMove[] = [];
  const newFoldersNeeded = new Set<string>();

  for (const file of files) {
    if (file.mimeType === FOLDER_MIME) continue;
    if (!file.id || !file.name) continue;
    if (SKIP_MIMES.has(file.mimeType ?? '')) continue;

    const target = matchRule(file.name, rules);
    if (!target) continue;

    if (!folderNames.has(target)) newFoldersNeeded.add(target);

    moves.push({
      fileId: file.id,
      name: file.name,
      mimeType: file.mimeType ?? '',
      targetFolderName: target,
      reason: `matched keyword rule → ${target}`,
    });
  }

  return {
    moves,
    newFoldersToCreate: [...newFoldersNeeded],
    totalScanned: files.length,
  };
}

export async function applyPlan(
  userId: string,
  moves: PlannedMove[],
  newFolders: string[],
  onProgress: (done: number, total: number) => void
): Promise<{ succeeded: number; failed: number; errors: string[] }> {
  const drive = getDriveClient(userId);

  const folderIdMap = new Map<string, string>();

  // Fetch existing folders
  const existing = await drive.files.list({
    q: `mimeType = '${FOLDER_MIME}' and trashed = false`,
    fields: 'files(id, name)',
    pageSize: 500,
  });
  for (const f of existing.data.files ?? []) {
    if (f.name && f.id) folderIdMap.set(f.name, f.id);
  }

  // Create missing folders
  for (const name of newFolders) {
    if (folderIdMap.has(name)) continue;
    const res = await drive.files.create({
      requestBody: { name, mimeType: FOLDER_MIME },
      fields: 'id',
    });
    folderIdMap.set(name, res.data.id!);
  }

  let succeeded = 0;
  let failed = 0;
  const errors: string[] = [];

  for (let i = 0; i < moves.length; i++) {
    const move = moves[i];
    const targetId = folderIdMap.get(move.targetFolderName);
    if (!targetId) { failed++; errors.push(`${move.name}: target folder not found`); continue; }

    try {
      const meta = await drive.files.get({ fileId: move.fileId, fields: 'parents, ownedByMe' });
      const currentParents = meta.data.parents ?? [];

      if (meta.data.ownedByMe) {
        await drive.files.update({
          fileId: move.fileId,
          addParents: targetId,
          removeParents: currentParents.join(',') || undefined,
          fields: 'id',
        });
      } else {
        // Create a shortcut for files we don't own
        await drive.files.create({
          requestBody: {
            name: move.name,
            mimeType: 'application/vnd.google-apps.shortcut',
            parents: [targetId],
            shortcutDetails: { targetId: move.fileId },
          },
          fields: 'id',
        });
      }
      succeeded++;
    } catch (err: any) {
      failed++;
      errors.push(`${move.name}: ${err.message}`);
    }

    onProgress(i + 1, moves.length);
    await new Promise((r) => setTimeout(r, 80));
  }

  return { succeeded, failed, errors };
}
