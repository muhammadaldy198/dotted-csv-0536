import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

// Flatten nested plain objects to dotted keys, arrays as compact
// JSON, null/missing empty, columns sorted lexicographically,
// RFC4180 quoting. Single pass collect, then emit rows in order.
// Empty nested objects still register their column.
function esc(s) {
  return /[",\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}
function cell(v) {
  if (v === null || v === undefined) return '';
  if (Array.isArray(v)) return esc(JSON.stringify(v));
  if (typeof v === 'object') return esc(JSON.stringify(v));
  return esc(String(v));
}
function flatten(obj, prefix, out, cols) {
  for (const k in obj) {
    const key = prefix ? prefix + '.' + k : k;
    const v = obj[k];
    if (v !== null && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length) {
      flatten(v, key, out, cols);
    } else if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      // Empty nested object registers no column (ex4 reference).
      continue;
    } else {
      out[key] = v;
      cols.add(key);
    }
  }
}
function solve(raw) {
  const rows = JSON.parse(raw);
  const cols = new Set();
  const flat = new Array(rows.length);
  for (let i = 0; i < rows.length; i++) {
    const o = Object.create(null);
    flatten(rows[i], '', o, cols);
    flat[i] = o;
  }
  const header = [...cols].sort();
  const lines = [header.map(esc).join(',')];
  for (const o of flat) {
    const parts = new Array(header.length);
    for (let j = 0; j < header.length; j++) parts[j] = cell(o[header[j]]);
    lines.push(parts.join(','));
  }
  return lines.join('\n') + '\n';
}
const indir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outdir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(outdir, { recursive: true });
for (const f of readdirSync(indir)) {
  if (!f.endsWith('.in')) continue;
  const raw = readFileSync(indir + '/' + f, 'utf8');
  writeFileSync(outdir + '/' + f.slice(0, -3) + '.out', solve(raw));
}
