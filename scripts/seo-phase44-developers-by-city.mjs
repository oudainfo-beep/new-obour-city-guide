/**
 * seo-phase44-developers-by-city.mjs
 * صفحتان منفصلتان لمطوري كل مدينة:
 *   /developers/obour/       مطورو مدينة العبور
 *   /developers/new-obour/   مطورو العبور الجديدة
 *
 * القواعد:
 *  - الدرجات والترتيب من scripts/lib/developers-data.mjs فقط (نفس المعايير ونفس
 *    قاعدة الترتيب) — الصفحة تُصفّي الجدول حسب المدينة ولا تعيد ترتيب أحد يدويًا.
 *  - تفاصيل الشركات والمشروعات من scripts/lib/developers-projects.mjs (منقولة من
 *    البيانات المراجَعة أو من المواقع الرسمية).
 *  - رابط خارجي nofollow واحد لكل مطور (موقعه الرسمي إن وُجد).
 *  - idempotent: الصفحتان تُعاد كتابتهما بالكامل، وحقن الروابط في /developers/ محمي.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEVELOPERS, CRITERIA, RANK_RULE, COMMON_GAP } from "./lib/developers-data.mjs";
import { PROFILES, CITY } from "./lib/developers-projects.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const clientDir = path.join(root, "client");
const SITE = "https://obourguide.com";
const MODIFIED = "2026-11-30";
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const siteLabel = (u) => (u || "").replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "");

function loadChrome() {
  const donor = fs.readFileSync(path.join(clientDir, "about-us", "index.html"), "utf8");
  return {
    head: donor.match(/<head>[\s\S]*?<\/head>/)[0],
    header: donor.match(/<body>([\s\S]*?)<nav class="breadcrumb"/)[1],
    footer: donor.match(/<\/main>([\s\S]*?)<\/body>/)[1],
  };
}
function buildHead(head, { title, description, url, image, schemas }) {
  let h = head;
  h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`);
  h = h.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${description}">`);
  h = h.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  h = h.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${title}">`);
  h = h.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${description}">`);
  h = h.replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  if (image) h = h.replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${SITE}${image}">`);
  const ld = schemas.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join("");
  h = h.replace(/(<script type="application\/ld\+json">[\s\S]*?<\/script>)+/, ld);
  return h;
}

// مطورو المدينة: كل من له مشروع واحد على الأقل فيها — بنفس ترتيب الجدول الكامل
function developersOf(cityKey) {
  return DEVELOPERS
    .map((d) => ({ d, p: PROFILES[d.slug], projects: (PROFILES[d.slug]?.projects || []).filter((x) => x.city === cityKey) }))
    .filter((x) => x.p && x.projects.length);
}

const CSS = `<style>
.dc-switch{display:flex;gap:.6rem;flex-wrap:wrap;margin:1.2rem 0 0}
.dc-switch a{padding:.55rem 1.1rem;border-radius:999px;border:1px solid currentColor;text-decoration:none;font-weight:700}
.dc-switch a[aria-current]{background:#123b2f;color:#fff;border-color:#123b2f}
.dc-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.8rem;margin:1.5rem 0}
.dc-stats div{background:#f4f1ea;border-radius:14px;padding:1rem}
.dc-stats b{display:block;font-size:1.6rem;color:#123b2f}
.dc-rank-table{width:100%}.dc-rank-table td,.dc-rank-table th{vertical-align:middle}
.dc-rank-table .r{font-weight:800;color:#123b2f}
.dc-card{border:1px solid #e3ddd0;border-radius:22px;padding:1.4rem;margin:2rem 0;background:#fff;box-shadow:0 8px 30px rgba(18,59,47,.06)}
.dc-card.top{border:2px solid #123b2f}
.dc-head{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}
.dc-badge{width:56px;height:56px;border-radius:16px;background:#123b2f;color:#fff;display:grid;place-items:center;font-size:1.5rem;font-weight:800;flex:none}
.dc-head h2{margin:0;font-size:1.45rem}
.dc-head small{display:block;color:#6b6457}
.dc-score{margin-inline-start:auto;text-align:center}
.dc-score b{display:block;font-size:1.8rem;color:#123b2f}.dc-score b small{display:inline;font-size:.9rem;color:#6b6457}.dc-score>small{color:#6b6457;font-size:.8rem}
.dc-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.6rem;margin:1rem 0}
.dc-facts div{background:#f7f5f0;border-radius:12px;padding:.7rem .9rem}
.dc-facts span{display:block;font-size:.8rem;color:#6b6457}
.dc-bars{display:grid;gap:.35rem;margin:1rem 0}
.dc-bars div{display:grid;grid-template-columns:170px 1fr 38px;gap:.6rem;align-items:center;font-size:.88rem}
.dc-bars i{display:block;height:8px;border-radius:8px;background:#e9e4d8;overflow:hidden}
.dc-bars i em{display:block;height:100%;background:#2f7d5b}
.dc-projects{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:1rem;margin-top:1rem}
.dc-proj{border:1px solid #ebe5d9;border-radius:16px;overflow:hidden;background:#fffdf9;display:flex;flex-direction:column}
.dc-proj figure{margin:0;position:relative;aspect-ratio:16/10;background:linear-gradient(135deg,#123b2f,#2f7d5b)}
.dc-proj figure img{width:100%;height:100%;object-fit:cover;display:block}
.dc-proj figure figcaption{position:absolute;bottom:.5rem;inset-inline-start:.5rem;background:rgba(0,0,0,.55);color:#fff;font-size:.72rem;padding:.15rem .5rem;border-radius:6px}
.dc-proj .ph{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:1.2rem;font-weight:800;text-align:center;padding:1rem;background-image:radial-gradient(rgba(255,255,255,.12) 1px,transparent 1px);background-size:14px 14px}
.dc-proj .b{padding:.9rem 1rem 1rem;display:flex;flex-direction:column;gap:.45rem;flex:1}
.dc-proj h3{margin:0;font-size:1.1rem}
.dc-proj .pl{font-size:.85rem;color:#6b6457}
.dc-proj .st{font-size:.82rem;font-weight:700;color:#2f7d5b}
.dc-chips{display:flex;flex-wrap:wrap;gap:.35rem}
.dc-chips span{font-size:.76rem;background:#eef4f0;color:#123b2f;border-radius:999px;padding:.15rem .55rem}
.dc-proj p{margin:0;font-size:.9rem}.dc-proj p.am{font-size:.82rem;color:#4a5a52}
.dc-links{display:flex;gap:1rem;flex-wrap:wrap;margin-top:1rem;font-weight:700}
.dc-note{background:#f7f5f0;border-radius:12px;padding:.7rem 1rem;margin:.8rem 0 0;font-size:.9rem}.dc-also{font-size:.85rem;color:#6b6457;margin-top:.6rem}
@media(max-width:600px){.dc-bars div{grid-template-columns:110px 1fr 30px;font-size:.8rem}.dc-card{padding:1rem}.dc-head{flex-wrap:nowrap;align-items:flex-start}.dc-badge{width:44px;height:44px;font-size:1.2rem}.dc-head h2{font-size:1.15rem}.dc-score b{font-size:1.4rem}.dc-facts{grid-template-columns:1fr 1fr}.dc-facts div{padding:.55rem .7rem;font-size:.85rem}.dc-rank-table{min-width:0!important}.dc-rank-table th:nth-child(3),.dc-rank-table td:nth-child(3){display:none}.dc-stats{grid-template-columns:1fr 1fr}}
</style>`;

function projectCard(pr) {
  const media = pr.image
    ? `<figure><img src="${pr.image}" alt="${esc(pr.name)} — ${esc(pr.place)}" width="800" height="500" loading="lazy" decoding="async"><figcaption>${pr.imageKind === "illustration" ? "رسم توضيحي من الدليل" : `${({ render: "تصور معماري", photo: "صورة فعلية", plan: "المخطط العام" })[pr.imageKind] || "صورة"} — ${pr.credit === "web" ? "من المنشور عن المشروع" : "من موقع المطور"}`}</figcaption></figure>`
    : `<figure aria-hidden="true"><div class="ph">${esc(pr.name)}</div></figure>`;
  const chips = (pr.chips || []).length ? `<div class="dc-chips">${pr.chips.map((c) => `<span>${esc(c)}</span>`).join("")}</div>` : "";
  return `<article class="dc-proj">${media}<div class="b"><h3>${pr.compound ? `<a href="${pr.compound}">${esc(pr.name)}</a>` : esc(pr.name)}</h3><div class="pl">⌖ ${esc(pr.place)}</div>${pr.status ? `<div class="st">${esc(pr.status)}</div>` : ""}${chips}${pr.amen ? `<p class="am">✦ ${esc(pr.amen)}</p>` : ""}${pr.desc ? `<p>${esc(pr.desc)}</p>` : ""}</div></article>`;
}

function devCard({ d, p, projects }, cityRank, cityKey) {
  const otherKey = CITY[cityKey].other;
  const otherCount = p.projects.filter((x) => x.city === otherKey).length;
  const facts = [
    ...(p.founded ? [["التأسيس / البداية", p.founded]] : []),
    ...(p.group ? [["المجموعة", p.group]] : []),
    ...(p.facts || []).filter(([k]) => !(p.founded && k === "منذ")),
  ].slice(0, 5);
  const bars = d.scores.map((s, i) => `<div><span>${CRITERIA[i]}</span><i><em style="width:${(s / 5) * 100}%"></em></i><b>${s.toFixed(1)}</b></div>`).join("");
  const official = d.domain
    ? `<a href="${d.domain}" target="_blank" rel="nofollow noopener">الموقع الرسمي: ${siteLabel(d.domain)} ↗</a>`
    : `<span>${esc(d.sourceNote || "لا يوجد موقع رسمي ظاهر")}</span>`;
  return `<section class="dc-card${cityRank === 1 ? " top" : ""}" id="${d.slug}">
<div class="dc-head"><div class="dc-badge">${cityRank}</div><div><h2>${esc(d.name)}</h2><small>${esc(d.nameEn)} · ${esc(d.shortNote)}</small></div><div class="dc-score"><b>${d.totalLabel}<small>/5</small></b><small>المجموع</small></div></div>
<p>${esc(p.about)}</p>
${facts.length ? `<div class="dc-facts">${facts.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}</div>` : ""}
<div class="dc-bars" aria-label="درجات المعايير الخمسة">${bars}</div>
<h3>مشروعات ${esc(d.name.split(" (")[0])} في ${CITY[cityKey].label}${projects.some((x) => !x.note) ? ` (${projects.filter((x) => !x.note).length})` : ""}</h3>
<div class="dc-projects">${projects.filter((x) => !x.note).map(projectCard).join("")}</div>${projects.filter((x) => x.note).map((x) => `<p class="dc-note"><b>سابقة أعمال — ${esc(x.name)}</b> (${esc(x.place)}): ${esc([x.status, x.desc].filter(Boolean).join(" — "))}</p>`).join("")}
${otherCount ? `<p class="dc-also">وللشركة ${otherCount === 1 ? "مشروع" : otherCount + " مشروعات"} في <a href="/developers/${CITY[otherKey].slug}/#${d.slug}">${CITY[otherKey].label}</a>.</p>` : ""}
<div class="dc-links"><a href="/developers/${d.slug}/">الملف الكامل والمصادر ↖</a>${official}</div>
</section>`;
}

function cityPage(chrome, cityKey) {
  const C = CITY[cityKey];
  const O = CITY[C.other];
  const list = developersOf(cityKey);
  const url = `${SITE}/developers/${C.slug}/`;
  const projCount = list.reduce((n, x) => n + x.projects.length, 0);
  const top = list[0];
  const title = cityKey === "obour" ? "أفضل مطورين في العبور 2026: الشركات ومشروعاتها" : "أفضل مطورين العبور الجديدة 2026: الشركات والمشروعات";
  const description = `${list.length} مطورًا عقاريًا لهم مشروعات في ${C.label}، مرتبين على 5 معايير منشورة، مع مشروعات كل شركة بالتفصيل: المساحة والوحدات والحالة والأسعار المعلنة.`;
  const h1 = `مطورو ${C.label} العقاريون ومشروعاتهم`;
  const firstImg = top?.projects.find((x) => x.image)?.image;

  const table = `<div class="table-wrap"><table class="dc-rank-table"><thead><tr><th>#</th><th>المطور</th><th>مشروعاته في ${C.short}</th><th>المجموع</th></tr></thead><tbody>${list.map((x, i) =>
    `<tr><td class="r">${i + 1}</td><td><a href="#${x.d.slug}"><b>${esc(x.d.name)}</b></a></td><td>${x.projects.map((p) => esc(p.name)).join(" · ")}</td><td><strong>${x.d.totalLabel}</strong><small>/5</small></td></tr>`).join("")}</tbody></table></div>`;

  const faqs = [
    { q: `من أفضل مطور عقاري في ${C.label}؟`, a: `بحسب جدول الدليل (${top.d.reviewed}) يتصدر مطورو ${C.label} «${top.d.name}» بمجموع ${top.d.totalLabel}/5 على المعايير الخمسة المنشورة. الدرجة تقيس ما تنشره الشركة ويمكن التحقق منه، لا جودة كل وحدة — زر المشروع واطلب المستندات قبل التعاقد.` },
    { q: `كم عدد المطورين العقاريين في ${C.label}؟`, a: `يرصد الدليل ${list.length} مطورًا لهم ${projCount} مشروعًا معلنًا في ${C.label}، ضمن ${DEVELOPERS.length} مطورًا مقيَّمين في المدينتين.` },
    { q: "كيف يُحسب ترتيب المطورين؟", a: `خمسة معايير بنفس الوزن: ${CRITERIA.join("، ")}. ${RANK_RULE}` },
    { q: `ما الفرق بين صفحة ${C.label} وصفحة ${O.label}؟`, a: `كل صفحة تعرض فقط المطورين الذين لهم مشروع في المدينة نفسها ومشروعاتهم فيها. الشركة العاملة في المدينتين تظهر في الصفحتين بنفس الدرجة.` },
  ];

  const schemas = [
    { "@context": "https://schema.org", "@type": "CollectionPage", name: h1, url, inLanguage: "ar-EG", dateModified: MODIFIED,
      publisher: { "@id": SITE + "/#org" }, about: { "@type": "City", name: C.label, containedInPlace: { "@type": "AdministrativeArea", name: "محافظة القليوبية" } },
      ...(firstImg ? { primaryImageOfPage: { "@type": "ImageObject", url: SITE + firstImg } } : {}), isPartOf: { "@type": "WebSite", name: "دليل العبور والعبور الجديدة", url: SITE + "/" },
      mainEntity: { "@type": "ItemList", name: `مطورو ${C.label}`, numberOfItems: list.length, itemListOrder: "https://schema.org/ItemListOrderDescending",
        itemListElement: list.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: `${url}#${x.d.slug}`,
          item: { "@type": "Organization", "@id": `${SITE}/developers/${x.d.slug}/#developer`, name: x.d.name, alternateName: x.d.nameEn, ...(x.d.domain ? { sameAs: x.d.domain } : {}),
            description: `${x.d.totalLabel}/5 — ${x.d.shortNote}`, subjectOf: { "@type": "WebPage", url: `${SITE}/developers/${x.d.slug}/` } } })) } },
    { "@context": "https://schema.org", "@graph": list.flatMap((x) => x.projects.filter((pr) => !pr.note).map((pr, k) => ({
      "@type": /مول|Mall|Plaza|بلازا|Quest Commercial|Walk/i.test(pr.name) ? "ShoppingCenter" : "Residence",
      "@id": `${url}#${x.d.slug}-p${k + 1}`, name: pr.name, url: `${url}#${x.d.slug}`,
      ...(pr.image && pr.imageKind !== "illustration" ? { image: SITE + pr.image } : {}),
      address: { "@type": "PostalAddress", streetAddress: pr.place, addressLocality: C.label, addressRegion: "القليوبية", addressCountry: "EG" },
      containedInPlace: { "@type": "City", name: C.label },
      description: [`مشروع ${x.d.name}`, pr.status, ...(pr.chips || [])].filter(Boolean).join(" · "),
    }))) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "الرئيسية", item: SITE + "/" },
      { "@type": "ListItem", position: 2, name: "دليل المطورين", item: SITE + "/developers/" },
      { "@type": "ListItem", position: 3, name: `مطورو ${C.label}`, item: url } ] },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    { "@context": "https://schema.org", "@type": "Organization", "@id": SITE + "/#org", name: "دليل العبور والعبور الجديدة", url: SITE + "/", logo: SITE + "/brand/logo.png", publishingPrinciples: SITE + "/editorial-policy/" },
  ];

  const head = buildHead(chrome.head, { title, description, url, image: firstImg, schemas }).replace("</head>", `${CSS}</head>`);
  const breadcrumb = `<nav class="breadcrumb" aria-label="مسار التنقل"><div class="wrap"><ol><li><a href="${SITE}/">الرئيسية</a></li><li class="sep">›</li><li><a href="/developers/">دليل المطورين</a></li><li class="sep">›</li><li><span aria-current="page">مطورو ${C.label}</span></li></ol></div></nav>`;
  const intro = cityKey === "obour"
    ? "مدينة العبور القائمة: الأحياء من الأول إلى التاسع والحي المتميز ومنطقة الفيلات وجولف سيتي وواجهة طريق القاهرة–الإسماعيلية. هنا المشروعات المسلّمة التي يمكن زيارتها، والطروحات الجديدة داخل المدينة."
    : "العبور الجديدة: بيت الوطن (الحي 24) والحي 25 والحي 14 ومحور الخط العاشر والجولدن سكوير وعرابي الجديدة. أغلب مشروعاتها تحت الإنشاء، لذلك تزيد أهمية سجل التسليم والإدارة المعلنة.";
  const hero = `<section class="page-hero"><div class="grid-bg" aria-hidden="true"></div><div class="wrap hero-layout"><div class="hero-copy-block"><span class="tag">⌖ دليل المطورين · ${C.label}</span><h1>${h1}</h1><p>${description}</p><nav class="dc-switch" aria-label="اختر المدينة"><a href="/developers/obour/"${cityKey === "obour" ? ' aria-current="page"' : ""}>مطورو العبور</a><a href="/developers/new-obour/"${cityKey === "new" ? ' aria-current="page"' : ""}>مطورو العبور الجديدة</a><a href="/developers/">الجدول الكامل للمدينتين</a></nav></div></div></section>`;
  const body = `<p>${intro}</p>
<div class="dc-stats"><div><b>${list.length}</b><span>مطورًا لهم مشروعات في ${C.short}</span></div><div><b>${projCount}</b><span>مشروعًا معلنًا</span></div><div><b>5</b><span>معايير موحّدة على الجميع</span></div><div><b>${top.d.totalLabel}/5</b><span>أعلى مجموع: ${esc(top.d.name.split(" (")[0])}</span></div></div>
<h2>ترتيب مطوري ${C.label}</h2>
<p>${RANK_RULE} الترتيب هنا هو نفسه ترتيب <a href="/developers/">الجدول الكامل</a> بعد تصفيته على ${C.label}.</p>
${table}
${list.map((x, i) => devCard(x, i + 1, cityKey)).join("\n")}
<h2>ما ينقص عند الجميع</h2><p>${COMMON_GAP}</p>
<h2>أسئلة شائعة</h2><div class="faq-block">${faqs.map((f) => `<details><summary>${f.q}</summary><p>${f.a}</p></details>`).join("")}</div>
<p><small>آخر تحديث: ${MODIFIED}. الصور منقولة من المواقع الرسمية للمطورين أو مما نُشر عن المشروعات للتعريف بها، وحقوقها لأصحابها؛ أي مطور يطلب تعديل صورة أو حذفها يُستجاب له. المشروعات التي لم نجد لها صورة منشورة يظهر لها رسم توضيحي من الدليل لا يمثل التصميم الفعلي. لتصحيح أي بيان: <a href="/corrections/">اطلب تصحيحًا</a> · <a href="/methodology/">المنهجية</a> · <a href="/disclosure/">الإفصاح</a>.</small></p>`;
  const main = `<main>${hero}<section class="section"><div class="wrap">${body}</div></section></main>`;
  return `<!doctype html><html lang="ar" dir="rtl">${head}<body>${chrome.header}${breadcrumb}${main}${chrome.footer.replace(/آخر تحديث: [\u0600-\u06FF]+ \d{4}/, "آخر تحديث: نوفمبر 2026")}</body></html>`;
}

function linkFromIndex() {
  const file = path.join(clientDir, "developers", "index.html");
  let html = fs.readFileSync(file, "utf8");
  if (html.includes('class="dc-city-entry"')) return;
  const block = `<section class="section dc-city-entry"><div class="wrap"><h2>تصفّح المطورين حسب المدينة</h2><div class="quick-grid"><a class="quick-card" href="/developers/obour/"><small>01</small><span>⌑</span><b>مطورو مدينة العبور</b><em>الشركات ومشروعاتها في الأحياء 1–9 وجولف سيتي والحي المتميز.</em><i>↖</i></a><a class="quick-card" href="/developers/new-obour/"><small>02</small><span>⌑</span><b>مطورو العبور الجديدة</b><em>الشركات ومشروعاتها في بيت الوطن والحي 25 ومحور الخط العاشر.</em><i>↖</i></a></div></div></section>`;
  const next = html.replace(/(<main>[\s\S]*?<\/section>)/, `$1${block}`);
  if (next !== html) fs.writeFileSync(file, next);
}

const chrome = loadChrome();
for (const key of ["obour", "new"]) {
  const dir = path.join(clientDir, "developers", CITY[key].slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), cityPage(chrome, key), "utf8");
  console.log(`phase44: /developers/${CITY[key].slug}/ — ${developersOf(key).length} مطورين`);
}
linkFromIndex();
