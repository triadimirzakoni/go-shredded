// Tanggal lokal user (bukan UTC) — memperbaiki bug "hari ini" di WIB.
export function localDateString(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
