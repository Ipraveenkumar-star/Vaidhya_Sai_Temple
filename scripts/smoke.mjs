// Smoke test: run AFTER "npm run build" with the server started ("npm start").
// Usage: node scripts/smoke.mjs [baseUrl]
const base = process.argv[2] ?? "http://localhost:3000";
const locales = ["ta", "en", "hi"];
const slugs = ["about", "darshan", "daily-pooja", "poojas", "book", "events", "donate", "gallery", "bhajans", "contact", "policies"];
let failed = 0;

const check = (ok, label, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok ? "" : "  -> " + extra}`);
  if (!ok) failed++;
};
const get = (path, headers = {}) => fetch(base + path, { redirect: "manual", headers });

// Chooser
let r = await get("/");
let html = await r.text();
check(r.status === 200, "/ shows chooser (200)", r.status);
check(["தமிழ்", "English", "हिन्दी"].every((x) => html.includes(x)), "chooser lists all 3 languages");

// Returning visitor
r = await get("/", { cookie: "NEXT_LOCALE=hi" });
check(r.status >= 300 && r.status < 400 && r.headers.get("location")?.endsWith("/hi"), "cookie -> redirect to /hi", r.headers.get("location"));

// Language-less path
r = await get("/about");
check(r.headers.get("location")?.endsWith("/en/about"), "/about -> /en/about", r.headers.get("location"));

// Every page in every language
for (const l of locales) {
  r = await get(`/${l}`);
  html = await r.text();
  check(r.status === 200, `/${l} home 200`, r.status);
  check(html.includes(`<html lang="${l}"`), `/${l} has lang="${l}"`);
  check(/id="main"/.test(html) && /href="#main"/.test(html), `/${l} has skip link + main landmark`);
  check(/DEMO|டெமோ|डेमो/.test(html), `/${l} shows demo banner`);
  if (l === "ta") check(/[\u0B80-\u0BFF]/.test(html) && html.includes("இன்று கோயிலில்"), "/ta home is in Tamil");
  if (l === "hi") check(html.includes("आज मंदिर में"), "/hi home is in Hindi");
  if (l === "en") check(html.includes("Today at the temple"), "/en home is in English");
  check(html.includes("noindex"), `/${l} is noindex while in demo mode`);
  for (const s of slugs) {
    r = await get(`/${l}/${s}`);
    check(r.status === 200, `/${l}/${s} 200`, r.status);
  }
}

// 404 pages
for (const [l, word] of [["en", "Page not found"], ["ta", "பக்கம் கிடைக்கவில்லை"], ["hi", "पृष्ठ नहीं मिला"]]) {
  r = await get(`/${l}/does-not-exist`);
  html = await r.text();
  check(r.status === 404, `/${l}/does-not-exist is 404`, r.status);
  check(html.includes(word), `/${l} 404 text is translated`, "missing: " + word);
}

// Phase 2: every section is a REAL page (not the old "being prepared" placeholder)
const headings = {
  about: { en: "Our story", ta: "எங்கள் வரலாறு", hi: "हमारी कथा" },
  darshan: { en: "Weekly opening hours", ta: "வார திறப்பு நேரங்கள்", hi: "साप्ताहिक खुलने का समय" },
  "daily-pooja": { en: "Morning Aarti (demo)", ta: "காலை ஆரத்தி (டெமோ)", hi: "प्रातः आरती (डेमो)" },
  poojas: { en: "Suggested offering", ta: "பரிந்துரைக்கப்படும் காணிக்கை", hi: "सुझाई गई भेंट" },
  book: { en: "How it works", ta: "இது எப்படிச் செயல்படுகிறது", hi: "यह कैसे काम करता है" },
  events: { en: "Upcoming", ta: "வரவிருப்பவை", hi: "आगामी" },
  donate: { en: "Ways to give", ta: "வழங்கும் வழிகள்", hi: "सहयोग के तरीके" },
  gallery: { en: "Photos are placeholders", ta: "புகைப்படங்கள் மாதிரியானவை", hi: "चित्र नमूना हैं" },
  bhajans: { en: "Sai Aarti (demo entry)", ta: "சாயி ஆரத்தி (டெமோ பதிவு)", hi: "साईं आरती (डेमो प्रविष्टि)" },
  contact: { en: "Show map", ta: "வரைபடத்தைக் காட்டு", hi: "मानचित्र दिखाएँ" },
  policies: { en: "Privacy", ta: "தனியுரிமை", hi: "गोपनीयता" },
};
for (const l of locales) {
  for (const [slug, words] of Object.entries(headings)) {
    html = await (await get(`/${l}/${slug}`)).text();
    check(html.includes(words[l]), `/${l}/${slug} real content in ${l}`, "missing: " + words[l]);
    check(!html.includes("being prepared") && !html.includes("தயாராகி வருகிறது"), `/${l}/${slug} is not a placeholder`);
    check((html.match(/<h1/g) ?? []).length === 1, `/${l}/${slug} has exactly one h1`);
  }
}
html = await (await get("/en/contact")).text();
check(!html.includes("<iframe"), "contact: no Google iframe until the visitor presses 'Show map'");
html = await (await get("/en/donate")).text();
check(/not active/i.test(html) && !/razorpay/i.test(html), "donate: clearly inactive, no payment script");
html = await (await get("/en/poojas")).text();
check(html.includes("₹251"), "poojas: amounts formatted in rupees");
r = await get("/robots.txt"); html = await r.text();
check(/Disallow: \//.test(html), "robots.txt blocks all crawlers in demo mode");
r = await get("/sitemap.xml"); html = await r.text();
check(r.status === 200 && html.includes("/ta/about") && html.includes("hreflang") || html.includes("xhtml:link"), "sitemap lists pages with language alternates");

// Phase 5: the booking status page exists in every language and is not indexed
for (const l of locales) {
  r = await get(`/${l}/book/status`);
  html = await r.text();
  check(r.status === 200, `/${l}/book/status 200`, r.status);
  check(html.includes("noindex"), `/${l}/book/status is noindex`);
  check((html.match(/<h1/g) ?? []).length === 1, `/${l}/book/status has exactly one h1`);
}
r = await get("/en/book"); html = await r.text();
check(/<form[^>]*>[\s\S]*name="slotId"/.test(html) === false, "/en/book: no booking form is shown when the database is not connected");

// Security headers
r = await get("/en");
check(r.headers.get("x-content-type-options") === "nosniff", "security header: nosniff");
check(r.headers.get("x-frame-options") === "SAMEORIGIN", "security header: X-Frame-Options");

console.log(failed === 0 ? "\nALL SMOKE CHECKS PASSED" : `\n${failed} CHECK(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
