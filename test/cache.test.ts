declare const require: (m: string) => any;
const assert = require('node:assert/strict');
import { invalidate, memo } from '../lib/cache';

(async () => {
  let calls = 0;
  const fn = () => { calls++; return Promise.resolve(calls); };

  // request bersamaan / berdekatan memakai promise yang sama
  const [a, b] = await Promise.all([memo('profile:u1', fn, 1000, 0), memo('profile:u1', fn, 1000, 500)]);
  assert.equal(a, 1); assert.equal(b, 1); assert.equal(calls, 1);
  // kedaluwarsa -> ambil ulang
  assert.equal(await memo('profile:u1', fn, 1000, 1500), 2);
  // key berbeda tidak tercampur
  assert.equal(await memo('days:u1', fn, 1000, 1500), 3);
  // invalidate per awalan
  invalidate('profile:');
  assert.equal(await memo('profile:u1', fn, 1000, 1600), 4);
  assert.equal(await memo('days:u1', fn, 1000, 1600), 3, 'days tidak ikut terhapus');
  invalidate();
  assert.equal(await memo('days:u1', fn, 1000, 1600), 5);

  // kegagalan tidak disimpan
  let fails = 0;
  const bad = () => { fails++; return Promise.reject(new Error('jaringan')); };
  await assert.rejects(memo('x', bad, 1000, 0));
  await new Promise((r) => setTimeout(r, 0));
  await assert.rejects(memo('x', bad, 1000, 10));
  assert.equal(fails, 2, 'gagal -> dicoba lagi, bukan error tersimpan');

  console.log('✅ tes cache lolos');
})().catch((e) => { console.error(e); (globalThis as any).process.exit(1); });
