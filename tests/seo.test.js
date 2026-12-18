const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const host = 'https://qaflex-studio-site.pages.dev/';
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const sitemap = read('sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
test('sitemap URLs are unique and use Cloudflare canonical routes', () => {
  assert.ok(urls.length > 0);
  assert.equal(new Set(urls).size, urls.length);
  for (const url of urls) {
    assert.ok(url.startsWith(host), url);
    assert.ok(!url.endsWith('.html'), url);
  }
  assert.ok(read('robots.txt').includes('Sitemap: ' + host + 'sitemap.xml'));
});
test('sitemap routes have matching existing pages and canonical tags', () => {
  for (const url of urls) {
    const route = url.slice(host.length);
    const file = !route ? 'index.html' : route.endsWith('/') ? route + 'index.html' : route + '.html';
    const html = read(file);
    const canonical = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
    assert.ok(canonical, file + ' missing canonical');
    assert.equal(canonical[1], url, file);
    assert.doesNotMatch(html, /<meta[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i, file);
  }
});
test('missing URLs have a dedicated noindex 404 page', () => {
  assert.match(read('404.html'), /name="robots" content="noindex,follow"/);
});
test('homepage still offers 15 published digital-product links, 3 PDFs and newsletter signup', () => {
  const html = read('index.html');
  const products = new Set(html.match(/https:\/\/rahulsrivastava\.gumroad\.com\/l\/[a-z0-9]+/g));
  assert.ok(products.size >= 15);
  assert.ok((html.match(/href="[^"]+\.pdf"/g) || []).length >= 3);
  assert.match(html, /<iframe[^>]+title="QAFlex Studio email signup form"/);
});
