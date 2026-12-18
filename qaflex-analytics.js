/* QAFlex Studio: opt-in Google Analytics for the main QA site only. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else factory().start(root, root.document);
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  const MEASUREMENT_ID = "G-PP9ZSYV8VK";
  const HOST = "qaflex-studio-site.pages.dev";
  const CONSENT_KEY = "qaflex_analytics_consent_v1";
  const ROUTES = new Set(["/about","/ai-qa-agents","/api-tool","/blog/api-idempotency-testing","/blog/build-api-regression-suite","/blog/","/blog/playwright-accessibility-testing-axe-core","/blog/playwright-github-actions-ci-pipeline","/blog/playwright-network-mocking","/blog/qa-release-readiness-checklist","/blog/reduce-flaky-playwright-tests","/contact","/","/json-tool","/privacy","/qa-tool","/regex-tool","/status-codes","/terms","/tools"]);
  const TOOLS = new Set(["/qa-tool", "/api-tool", "/json-tool", "/regex-tool", "/status-codes", "/tools", "/ai-qa-agents"]);
  const CAMPAIGN_SOURCES = new Set(["linkedin", "instagram", "youtube", "newsletter", "email", "google", "bing"]);
  const CAMPAIGN_MEDIUMS = new Set(["organic_social", "social", "email", "referral", "organic"]);
  const CAMPAIGN_NAMES = new Set(["qaflex_studio", "qaflex_launch", "qaflex_tools"]);
  const DENIED = { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  const ANALYTICS_ONLY = { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  const disableKey = "ga-disable-" + MEASUREMENT_ID;
  const normalize = p => p.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
  function safeLocation(actual, canonical) {
    const a = new URL(actual);
    const c = new URL(canonical || actual, actual);
    const path = normalize(c.pathname);
    const clean = new URL("https://" + HOST + (c.hostname === HOST && ROUTES.has(path) ? path : "/"));
    // Only known, non-personal campaign values are carried forward.
    [["utm_source", CAMPAIGN_SOURCES], ["utm_medium", CAMPAIGN_MEDIUMS], ["utm_campaign", CAMPAIGN_NAMES]].forEach(([key, allowed]) => {
      const val = a.searchParams.get(key);
      if (val && allowed.has(val.toLowerCase())) clean.searchParams.set(key, val.toLowerCase());
    });
    return clean.href;
  }
  function safeReferrer(ref) {
    if (!ref) return "";
    try {
      const u = new URL(ref);
      if (u.protocol !== "https:" && u.protocol !== "http:") return "";
      if (u.hostname === HOST && ROUTES.has(normalize(u.pathname))) return u.origin + normalize(u.pathname);
      return u.origin + "/";
    } catch (_) { return ""; }
  }
  function classifyLink(href, base) {
    if (typeof href !== "string" || !href) return null;
    if (/^mailto:qaflex121@gmail\.com(?:\?|$)/i.test(href)) return { name: "contact_click", params: { contact_type: /consultation/i.test(href) ? "consultation" : "email" } };
    let u; try { u = new URL(href, base); } catch (_) { return null; }
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (u.hostname === "rahulsrivastava.gumroad.com" && /^\/l\/[a-z0-9]+\/?$/i.test(u.pathname)) {
      return { name: "product_click", params: { product_id: u.pathname.split("/")[2] } };
    }
    if (u.hostname !== HOST) return null;
    if (/^\/resources\/qaflex-[a-z0-9-]+\.pdf$/i.test(u.pathname)) {
      return { name: "resource_download_click", params: { resource_name: u.pathname.split("/").pop() } };
    }
    if (u.hash === "#newsletter") return { name: "newsletter_interest", params: {} };
    const p = normalize(u.pathname);
    if (TOOLS.has(p)) return { name: "tool_open", params: { tool_name: p.slice(1) } };
    return null;
  }
  function readPreference(w) {
    try { const val = w.localStorage.getItem(CONSENT_KEY); return val === "granted" || val === "denied" ? val : null; } catch (_) { return null; }
  }
  function savePreference(w, value) { try { w.localStorage.setItem(CONSENT_KEY, value); } catch (_) {} }
  function deleteAnalyticsCookies(w, d) {
    let names;
    try { names = (d.cookie || "").split(";").map(c => c.split("=")[0].trim()).filter(n => /^_ga(?:_|$)/.test(n)); } catch (_) { return; }
    names.forEach(name => {
      try {
        d.cookie = name + "=; Max-Age=0; Path=/; SameSite=Lax";
        d.cookie = name + "=; Max-Age=0; Path=/; Domain=" + w.location.hostname + "; SameSite=Lax";
      } catch (_) {}
    });
  }
  function createController(w, d) {
    let consent = readPreference(w);
    let started = false;
    let pageLocation = "";
    let pageReferrer = "";
    w[disableKey] = consent !== "granted";
    function load() {
      if (started || consent !== "granted") return false;
      started = true;
      w[disableKey] = false;
      const canonical = d.querySelector('link[rel="canonical"]');
      pageLocation = safeLocation(w.location.href, canonical && canonical.href);
      pageReferrer = safeReferrer(d.referrer);
      w.dataLayer = w.dataLayer || [];
      w.gtag = w.gtag || function () { w.dataLayer.push(arguments); };
      w.gtag("consent", "default", { ...DENIED });
      w.gtag("consent", "update", { ...ANALYTICS_ONLY });
      w.gtag("set", { allow_google_signals: false, allow_ad_personalization_signals: false, url_passthrough: false, page_location: pageLocation, page_referrer: pageReferrer });
      w.gtag("js", new Date());
      w.gtag("config", MEASUREMENT_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, page_location: pageLocation, page_referrer: pageReferrer, cookie_expires: 60 * 60 * 24 * 90, cookie_update: false });
      w.gtag("event", "page_view", { page_location: pageLocation, page_referrer: pageReferrer, page_title: d.title });
      const tag = d.createElement("script");
      tag.async = true;
      tag.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(MEASUREMENT_ID);
      tag.id = "qaflex-ga4-tag";
      d.head.appendChild(tag);
      return true;
    }
    function setPreference(value) {
      if (value !== "granted" && value !== "denied") return;
      consent = value;
      savePreference(w, value);
      if (value === "granted") load();
      else {
        w[disableKey] = true;
        deleteAnalyticsCookies(w, d);
        if (started) w.location.reload(); // Stop the loaded tag and create a fresh, denied page.
      }
    }
    function trackLink(href) {
      if (!started || consent !== "granted") return false;
      const e = classifyLink(href, w.location.href);
      if (!e) return false;
      w.gtag("event", e.name, { ...e.params, page_location: pageLocation, page_referrer: pageReferrer });
      return true;
    }
    return { load, setPreference, trackLink, getPreference: () => consent };
  }
  function start(w, d) {
    // Production-only; preview and legacy mirror traffic must not contaminate GA4.
    if (!w || !d || w.location.hostname !== HOST) return;
    if (d.getElementById("qaflex-analytics-preferences")) return;
    const controller = createController(w, d);
    const style = d.createElement("style");
    style.textContent = "#qaflex-analytics-preferences{position:fixed;z-index:10000;left:16px;bottom:16px;width:min(390px,calc(100% - 32px));font:14px/1.5 system-ui,sans-serif;color:#142033;pointer-events:none}#qaflex-analytics-preferences *{box-sizing:border-box}#qaflex-analytics-preferences button,#qaflex-analytics-preferences section{pointer-events:auto}#qaflex-analytics-preferences section{background:#fff;border:1px solid #c9dce5;border-radius:14px;padding:16px;margin-bottom:8px;box-shadow:0 7px 28px #14203324}#qaflex-analytics-preferences h2{font-size:16px;line-height:1.25;margin:0 0 8px;color:#142033}#qaflex-analytics-preferences p{margin:0 0 12px;color:#39485b;font-size:14px}#qaflex-analytics-preferences a{color:#087d7a;text-decoration:underline}#qaflex-analytics-preferences button{cursor:pointer;background:#fff;border:1px solid #087d7a;color:#087d7a;border-radius:8px;padding:8px 12px;font:600 13px/1.4 system-ui,sans-serif;min-height:36px}#qaflex-analytics-preferences button:hover{background:#e9fbf8}#qaflex-analytics-preferences button:focus-visible,#qaflex-analytics-preferences a:focus-visible{outline:3px solid #16a6a1;outline-offset:2px}#qaflex-analytics-preferences [hidden]{display:none!important}.qaflex-consent-actions{display:flex;gap:8px;flex-wrap:wrap}.qaflex-consent-actions button{flex:1}";
    d.head.appendChild(style);
    const widget = d.createElement("div");
    widget.id = "qaflex-analytics-preferences";
    widget.innerHTML = '<section id="qaflex-consent-panel" role="region" aria-label="Analytics preferences" hidden><h2>Optional analytics</h2><p>Help QAFlex Studio understand what is useful. Analytics is optional; all tools work if you decline. <a href="/privacy">Privacy policy</a>.</p><div class="qaflex-consent-actions"><button type="button" data-consent="granted">Allow analytics</button><button type="button" data-consent="denied">Decline</button></div></section><button type="button" id="qaflex-consent-settings" aria-expanded="false" aria-controls="qaflex-consent-panel">Analytics settings</button>';
    d.body.appendChild(widget);
    const panel = widget.querySelector("section");
    const settings = widget.querySelector("#qaflex-consent-settings");
    function show(open) { panel.hidden = !open; settings.setAttribute("aria-expanded", String(open)); }
    show(!controller.getPreference());
    settings.addEventListener("click", function () { show(panel.hidden); if (!panel.hidden) widget.querySelector('[data-consent="granted"]').focus(); });
    widget.querySelectorAll("[data-consent]").forEach(btn => btn.addEventListener("click", function () {
      controller.setPreference(btn.dataset.consent);
      show(false);
      settings.focus();
    }));
    d.addEventListener("click", function (event) {
      const target = event.target && event.target.closest && event.target.closest("a[href]");
      if (target) controller.trackLink(target.getAttribute("href"));
    }, { capture: true, passive: true });
    controller.load();
  }
  return { MEASUREMENT_ID, HOST, CONSENT_KEY, safeLocation, safeReferrer, classifyLink, createController, start };
});
