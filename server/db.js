// Tiny file-based database: all data is saved in data.json (no install needed).
import fs from 'fs';
const FILE = new URL('./data.json', import.meta.url);
const empty = { users: [], listings: [], resources: [], requests: [], seq: {} };
export const data = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : structuredClone(empty);
data.inquiries ||= [];
export const save = () => fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
export function insert(table, row) {
  data.seq[table] = (data.seq[table] || 0) + 1;
  const r = { id: data.seq[table], created_at: new Date().toISOString(), ...row };
  data[table].push(r);
  save();
  return r;
}
