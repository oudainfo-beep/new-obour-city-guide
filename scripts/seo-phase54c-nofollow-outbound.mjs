/**
 * seo-phase54c-nofollow-outbound.mjs
 * ==================================
 * قرار صاحب الموقع (6 ديسمبر 2026): كل اللينكات الخارجية تفضل قابلة للضغط،
 * بس كلها rel="nofollow" بنفس الشكل — نفس المعاملة لكل المواقع بدون تمييز،
 * والدليل مايدّيش باك لينك لأي حد.
 *
 * يشتغل على ناتج البناء النهائي (dist/public) كآخر خطوة قبل النشر، فأي لينك
 * خارجي تضيفه مرحلة أو سكربت يومي بعدين بياخد nofollow تلقائيًا.
 * لا يحذف أي لينك ولا يغيّر أي نص. لينكات obourguide.com والروابط النسبية
 * وtel:/mailto: لا تُلمس.
 */

import fs from "node:fs";
import path from "node:path";

const OWN_HOSTS = new Set(["obourguide.com", "www.obourguide.com"]);
// 18 ديسمبر 2026: رابط الفوتر لدليل الكمبوندات obour.dev يفضل dofollow (طلب صاحب الموقع).
const FOLLOW_HOSTS = new Set(["obour.dev", "www.obour.dev"]);

function isExternal(href) {
  let url;
  try {
    url = new URL(href);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  const h = url.hostname.toLowerCase();
  return !OWN_HOSTS.has(h) && !FOLLOW_HOSTS.has(h);
}

const A_OPEN_RE = /<a\b([^>]*)>/gi;
const HREF_RE = /\bhref\s*=\s*(["'])(.*?)\1/i;
const REL_RE = /\brel\s*=\s*(["'])(.*?)\1/i;

export function nofollowOutbound(html, stats) {
  return html.replace(A_OPEN_RE, (whole, attrs) => {
    const m = attrs.match(HREF_RE);
    if (!m || !isExternal(m[2].replace(/&amp;/g, "&").trim())) return whole;
    const rel = attrs.match(REL_RE);
    if (rel && /\bnofollow\b/i.test(rel[2])) return whole;
    stats.changed++;
    if (rel) return `<a${attrs.replace(REL_RE, (r, q, v) => `rel=${q}${v.trim()} nofollow${q}`)}>`;
    return `<a${attrs} rel="nofollow noopener">`;
  });
}

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith(".html")) out.push(p);
  }
  return out;
}

export function runNofollowOutbound(distPublic, report) {
  const stats = { files: 0, changed: 0 };
  for (const file of walk(distPublic, [])) {
    const html = fs.readFileSync(file, "utf8");
    const next = nofollowOutbound(html, stats);
    if (next !== html) {
      fs.writeFileSync(file, next);
      stats.files++;
    }
  }
  report.push(`nofollow-outbound: ${stats.changed} external links set nofollow in ${stats.files} files`);
  return stats;
}

// تشغيل مباشر للاختبار: node scripts/seo-phase54c-nofollow-outbound.mjs <folder>
if (process.argv[1] && process.argv[1].endsWith("seo-phase54c-nofollow-outbound.mjs") && process.argv[2]) {
  const report = [];
  runNofollowOutbound(path.resolve(process.argv[2]), report);
  console.log(report.join("\n"));
}
