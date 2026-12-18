import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const ignored = new Set(['.git', '.github', 'node_modules', 'supabase']);
const htmlFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.well-known') continue;
    if (ignored.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.endsWith('.html')) htmlFiles.push(full);
  }
}
walk(root);
const errors = [];
for (const file of htmlFiles) {
  const text = fs.readFileSync(file, 'utf8');
  const rel = path.relative(root, file);
  if (!/<title>\s*[^<]{5,}<\/title>/i.test(text)) errors.push(rel + ': missing descriptive title');
  if (!/<meta\s+name=["']description["']\s+content=["'][^"']{40,}/i.test(text)) errors.push(rel + ': missing/short meta description');
  if (!/<html\s+lang=["'](en|hi)["']/i.test(text)) errors.push(rel + ': missing supported html lang');
  const refs = [...text.matchAll(/(?:href|src)=["']([^"'#]+)["']/gi)].map(m => m[1]);
  for (const ref of refs) {
    if (/^(https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(ref)) continue;
    const clean = decodeURIComponent(ref.split('?')[0]);
    // Root-relative paths resolve from the deployed site root, not the runner's filesystem root.\n    const target = ref.startsWith('/') ? path.resolve(root, '.' + clean) : path.resolve(path.dirname(file), clean);
    const candidates = [target, path.join(target, 'index.html')];
    if (!candidates.some(candidate => candidate.startsWith(root + path.sep) && fs.existsSync(candidate))) {
      errors.push(rel + ': missing local asset/link ' + ref);
    }
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Validated ' + htmlFiles.length + ' HTML pages: titles, descriptions, language tags and local links.');
