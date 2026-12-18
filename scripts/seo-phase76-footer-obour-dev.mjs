/**
 * seo-phase76-footer-obour-dev.mjs — رابط obour.dev في الفوتر (طلب صاحب الموقع، 18 ديسمبر 2026).
 *
 * يضيف رابطًا واحدًا لدليل الكمبوندات obour.dev في قسم «مسارات الدليل» بالفوتر،
 * بعد «دليل المطورين» مباشرة (العربي) و«Developers» (الإنجليزي).
 * الرابط dofollow: مستثنى من nofollow في seo-phase54c (FOLLOW_HOSTS).
 * idempotent: الفحص داخل <footer> فقط.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const clientDir = path.join(root, "client");

const RULES = [
  { after: '<a href="/developers/">دليل المطورين</a>', link: '<a href="https://obour.dev/">دليل كمبوندات العبور</a>' },
  { after: '<a href="/en/developers/">Developers</a>', link: '<a href="https://obour.dev/en/">Obour compounds directory</a>' },
];

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (["public", "node_modules"].includes(e.name)) continue;
      yield* walk(p);
    } else if (e.name === "index.html") yield p;
  }
}

let added = 0, have = 0, noAnchor = 0;
for (const file of walk(clientDir)) {
  const html = fs.readFileSync(file, "utf8");
  const fStart = html.indexOf("<footer");
  const fEnd = html.indexOf("</footer>");
  if (fStart < 0 || fEnd < 0) continue;
  let footer = html.slice(fStart, fEnd);
  if (footer.includes("https://obour.dev/")) { have++; continue; }
  const rule = RULES.find((r) => footer.includes(r.after));
  if (!rule) { noAnchor++; continue; }
  footer = footer.replace(rule.after, rule.after + rule.link);
  fs.writeFileSync(file, html.slice(0, fStart) + footer + html.slice(fEnd), "utf8");
  added++;
}
console.log(`[phase76] footer obour.dev: أُضيف إلى ${added} صفحة (موجود مسبقًا: ${have}، بلا مرساة: ${noAnchor})`);
