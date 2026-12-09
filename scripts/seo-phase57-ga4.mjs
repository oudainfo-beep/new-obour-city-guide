/**
 * seo-phase57-ga4.mjs
 * ===================
 * يحقن وسم Google Analytics 4 ‏(gtag.js) في <head> لكل الصفحات (idempotent).
 * معرّف القياس: G-0P12YGNTX2 (خاصية obourguide.com المستقلة).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const clientDir = path.join(root, "client");
const GA_ID = "G-0P12YGNTX2";
const SNIPPET =
  `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>` +
  `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');</script>`;
const MARKER = `gtag/js?id=${GA_ID}`;

function listHtml(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules") continue;
    if (e.isDirectory()) listHtml(path.join(dir, e.name), out);
    else if (e.name.endsWith(".html")) out.push(path.join(dir, e.name));
  }
  return out;
}

function main() {
  const files = listHtml(clientDir);
  let added = 0, already = 0, noHead = 0;
  for (const f of files) {
    let html = fs.readFileSync(f, "utf8");
    if (html.includes(MARKER)) { already++; continue; }
    if (!html.includes("</head>")) { noHead++; continue; }
    html = html.replace("</head>", `  ${SNIPPET}\n</head>`);
    fs.writeFileSync(f, html);
    added++;
  }
  console.log(`phase57 (GA4): أُضيف الوسم إلى ${added} صفحة — موجود مسبقًا: ${already} — بلا <head>: ${noHead}`);
}

main();
