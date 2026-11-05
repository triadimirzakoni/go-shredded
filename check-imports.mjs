#!/usr/bin/env node
// Memeriksa 3 hal yang menyebabkan "Module not found" saat build di Vercel (Linux, case-sensitive):
//  1) import yang file-nya tidak ada,  2) huruf besar/kecil nama file tidak cocok,
//  3) file ada di komputermu tetapi BELUM di-commit ke git (penyebab paling umum: `git commit -am` tidak ikut file baru).
// Jalankan sebelum push:  npm run check:imports
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
const skip = new Set(['node_modules', '.next', '.build', '.git', 'playwright-report', 'test-results']);
const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (skip.has(f.name)) continue;
    const p = path.join(d, f.name);
    f.isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(p) && files.push(p);
  }
})(root);

let tracked = null;
try {
  tracked = new Set(execSync('git ls-files', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().split('\n').filter(Boolean));
} catch { /* bukan repo git */ }

const exts = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];
const existsExact = (p) => {
  let cur = root;
  for (const part of path.relative(root, p).split(path.sep)) {
    if (!fs.existsSync(cur) || !fs.readdirSync(cur).includes(part)) return false; // case-sensitive
    cur = path.join(cur, part);
  }
  return fs.statSync(p).isFile();
};

const problems = [];
let n = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/from\s+['"]((?:@\/|\.\.?\/)[^'"]+)['"]/g)) {
    n++;
    const spec = m[1];
    const base = spec.startsWith('@/') ? path.join(root, spec.slice(2)) : path.resolve(path.dirname(f), spec);
    const hit = exts.map((e) => base + e).find(existsExact);
    const from = path.relative(root, f);
    if (!hit) problems.push(`✗ ${from} mengimpor "${spec}" tetapi file tidak ada (atau beda huruf besar/kecil)`);
    else if (tracked && !tracked.has(path.relative(root, hit).split(path.sep).join('/'))) {
      problems.push(`✗ ${from} mengimpor "${spec}" → ${path.relative(root, hit)} ada di komputermu tapi BELUM di-commit (git add)`);
    }
  }
}
if (problems.length) {
  console.error(problems.join('\n') + `\n\n${problems.length} masalah. Perbaiki lalu: git add -A && git commit && git push`);
  process.exit(1);
}
console.log(`✓ ${n} import di ${files.length} file ter-resolve${tracked ? ' dan semua file tujuan sudah ter-track git' : ' (bukan repo git: pemeriksaan commit dilewati)'}`);
