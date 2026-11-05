#!/usr/bin/env node
// Memastikan setiap selector yang dipakai tes E2E benar-benar ada di kode UI.
// Tidak butuh browser: jalankan sebelum/ sesudah mengubah teks UI.  `npm run e2e:lint`
import fs from 'node:fs';
import path from 'node:path';

const walk = (dir, exts, out = []) => {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.next', '.build', '.git'].includes(f.name)) continue;
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p, exts, out);
    else if (exts.some((e) => p.endsWith(e))) out.push(p);
  }
  return out;
};
const read = (p) => fs.readFileSync(p, 'utf8');

const src = ['app', 'components', 'lib', 'hooks', 'store'].filter(fs.existsSync).flatMap((d) => walk(d, ['.ts', '.tsx'])).map(read).join('\n');
const specs = walk('e2e', ['.spec.ts', '.setup.ts', 'helpers.ts']);

// data-testid yang ada di UI: literal dan template (${...} -> pola)
const idPatterns = [];
for (const m of src.matchAll(/data-testid=(?:"([^"]+)"|\{`([^`]+)`\})/g)) {
  const raw = m[1] ?? m[2];
  idPatterns.push(new RegExp('^' + raw.replace(/[.*+?^()|[\]\\]/g, '\\$&').replace(/\$\{[^}]*\}/g, '.+').replace(/\{/g, '\\{').replace(/\}/g, '\\}') + '$'));
}

const problems = [];
const unq = (s) => s.replace(/\\(.)/g, '$1');
let checked = 0;

for (const file of specs) {
  const text = read(file);
  const note = (kind, value) => problems.push(`${file}: ${kind} "${value}" tidak ditemukan di kode UI`);

  for (const m of text.matchAll(/getByTestId\((?:'([^']+)'|`([^`]+)`)\)/g)) {
    checked++;
    const id = m[1] ?? m[2];
    const sample = id.replace(/\$\{[^}]*\}/g, '1'); // template spec -> contoh nilai
    if (!idPatterns.some((re) => re.test(sample))) note('data-testid', id);
  }
  // Teks literal (string, bukan regex). Dinamis/regex dilewati dengan sengaja.
  const patterns = [
    /getByText\('((?:[^'\\]|\\.)*)'/g,
    /getByLabel\('((?:[^'\\]|\\.)*)'/g,
    /getByPlaceholder\('((?:[^'\\]|\\.)*)'/g,
    /getByRole\('[a-z]+',\s*\{\s*name:\s*'((?:[^'\\]|\\.)*)'/g,
  ];
  for (const re of patterns) for (const m of text.matchAll(re)) {
    checked++;
    const lit = unq(m[1]);
    // aria-label "KG set 1" dihasilkan dari `${label} set ${n}`: cocokkan potongan statis.
    const parts = lit.split(/\b\d+\b/).map((x) => x.trim()).filter(Boolean);
    if (!src.includes(lit) && !parts.every((p) => src.includes(p))) note('teks', lit);
  }
}

if (problems.length) {
  console.error(`✗ ${problems.length} selector tidak cocok dengan UI:\n` + problems.map((p) => '  - ' + p).join('\n'));
  process.exit(1);
}
console.log(`✓ ${checked} selector E2E cocok dengan kode UI (${specs.length} file tes)`);
