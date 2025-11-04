import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const root = path.join(__dirname, '../../');

export const OUTPUT_DIR = path.join(root, 'outputs');
export const UPLOAD_DIR = path.join(root, 'uploads');
export const ALLOC_JSON = path.join(OUTPUT_DIR, 'allocation.json');

export function ensureDirs() {
  [OUTPUT_DIR, UPLOAD_DIR].forEach((p) => {
    if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
  });
}

export function saveJSON(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export function readJSON(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}
