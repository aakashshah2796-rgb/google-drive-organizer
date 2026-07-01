import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(__dirname, '../../users.json');

interface UserRecord {
  id: string;
  email: string;
  refresh_token: string;
}

function load(): Record<string, UserRecord> {
  if (!fs.existsSync(DB_PATH)) return {};
  try { return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')); } catch { return {}; }
}

function save(data: Record<string, UserRecord>) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

export function upsertUser(id: string, email: string, refreshToken: string) {
  const data = load();
  data[id] = { id, email, refresh_token: refreshToken };
  save(data);
}

export function getUser(id: string): UserRecord | undefined {
  return load()[id];
}
