const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const a = require("../qaflex-analytics.js");
const BASE = "https://" + a.HOST + "/";
function fake(initial) {
  const values = new Map(initial ? [[a.CONSENT_KEY, initial]] : []);
  const tags = [];
  let reloads = 0;
  const win = { location: { hostname: a.HOST, href: BASE + "qa-tool?secret=private&email=someone", reload: () => reloads++ }, localStorage: { getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) } };
  const doc = { title: "Free QA Test Case Generator", referrer: "https://www.linkedin.com/feed/?private=abc", cookie: "_ga=abc; other=xyz", querySelector: () => ({href: BASE + "qa-tool"}), createElement: () => ({}), head: { appendChild: t => tags.push(t) } };
  return {win, doc, tags, values, reloads: () => reloads, controller: a.createController(win,doc)};
}
test("private data in query strings and referrer paths are not passed by custom tracking", () => {
  assert.equal(a.safeLocation(BASE + "qa-tool?email=someone&key=private&utm_source=linkedin&utm_medium=organic_social&utm_campaign=qaflex_launch&utm_content=private", BASE + "qa-tool"),
    BASE + "qa-tool?utm_source=linkedin&utm_medium=organic_social&utm_campaign=qaflex_launch");
  assert.equal(a.safeLocation(BASE + "qa-tool?utm_source=unknown&utm_campaign=untrusted", BASE + "qa-tool"), BASE + "qa-tool");
  assert.equal(a.safeReferrer("https://www.linkedin.com/in/private/?id=1"), "https://www.linkedin.com/");
  assert.equal(a.safeReferrer(BASE + "json-tool?input=secret"), BASE + "json-tool");
});
test("no analytics tag or event before explicit consent, including rejection", () => {
  const t = fake();
  assert.equal(t.controller.load(), false);
  assert.equal(t.controller.trackLink("https://rahulsrivastava.gumroad.com/l/ggijtw"), false);
  assert.equal(t.tags.length, 0);
  assert.equal(t.win.gtag, undefined);
  t.controller.setPreference("denied");
  assert.equal(t.values.get(a.CONSENT_KEY), "denied");
  assert.equal(t.tags.length, 0);
});
test("acceptance loads one tag, grants analytics only, and records one sanitized pageview", () => {
  const t = fake();
  t.controller.setPreference("granted");
  t.controller.setPreference("granted");
  assert.equal(t.tags.length, 1);
  assert.equal(t.tags[0].src, "https://www.googletagmanager.com/gtag/js?id=G-PP9ZSYV8VK");
  const calls = t.win.dataLayer.map(v => Array.from(v));
  assert.equal(calls[0][2].analytics_storage, "denied");
  assert.equal(calls[1][2].analytics_storage, "granted");
  assert.equal(calls[1][2].ad_storage, "denied");
  assert.equal(calls[1][2].ad_user_data, "denied");
  assert.equal(calls[1][2].ad_personalization, "denied");
  const config = calls.find(x => x[0] === "config");
  assert.equal(config[2].send_page_view, false);
  assert.equal(config[2].allow_google_signals, false);
  assert.equal(config[2].allow_ad_personalization_signals, false);
  const views = calls.filter(x => x[0] === "event" && x[1] === "page_view");
  assert.equal(views.length, 1);
  assert.equal(views[0][2].page_location, BASE + "qa-tool");
});
test("saved denial remains disabled, saved acceptance loads on a new page", () => {
  assert.equal(fake("denied").controller.load(), false);
  assert.equal(fake("granted").controller.load(), true);
});
test("only explicitly allowlisted interaction metadata is tracked", () => {
  const t = fake("granted");
  t.controller.load();
  assert.equal(t.controller.trackLink("https://rahulsrivastava.gumroad.com/l/ggijtw?email=secret"), true);
  assert.equal(t.controller.trackLink(BASE + "resources/qaflex-api-coverage-checklist.pdf?q=secret"), true);
  assert.equal(t.controller.trackLink("mailto:qaflex121@gmail.com?subject=Consultation&body=private"), true);
  assert.equal(t.controller.trackLink(BASE + "#newsletter"), true);
  assert.equal(t.controller.trackLink(BASE + "qa-tool.html?input=secret"), true);
  assert.equal(t.controller.trackLink("https://example.com/private"), false);
  const events = t.win.dataLayer.map(v => Array.from(v)).filter(x => x[0] === "event");
  assert.deepEqual(events.map(e => e[1]), ["page_view","product_click","resource_download_click","contact_click","newsletter_interest","tool_open"]);
  const serialized = JSON.stringify(events);
  assert.doesNotMatch(serialized, /secret|private|someone|@gmail\.com/);
});
test("withdrawal turns tracking off and reloads to unload the tag", () => {
  const t = fake("granted");
  t.controller.load();
  t.controller.setPreference("denied");
  assert.equal(t.values.get(a.CONSENT_KEY), "denied");
  assert.equal(t.win["ga-disable-" + a.MEASUREMENT_ID], true);
  assert.equal(t.controller.trackLink(BASE + "qa-tool"), false);
  assert.equal(t.reloads(), 1);
});
test("all main QA pages have one shared script and unrelated RealRep is untouched", () => {
  const root = path.join(__dirname, "..");
  const map = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
  const urls = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map(v => v[1]).filter(u => !u.includes("/realrep/"));
  for (const url of urls) {
    const route = new URL(url).pathname;
    const file = route.endsWith("/") ? route.slice(1) + "index.html" : route.slice(1) + ".html";
    const html = fs.readFileSync(path.join(root, file), "utf8");
    assert.equal((html.match(/<script src="(?:\.\.\/)?qaflex-analytics\.js" defer><\/script>/g)||[]).length, 1, file);
    assert.doesNotMatch(html, /googletagmanager\.com\/gtag\/js/, file);
  }
  assert.doesNotMatch(fs.readFileSync(path.join(root, "realrep/index.html"), "utf8"), /qaflex-analytics\.js/);
});
