#!/usr/bin/env node
/**
 * Post-process Mini App index.html for asset-CDN builds:
 * - bake Selectel CDN origin into __gnhAssetUrl helper
 * - CSS onerror → same-origin /assets/... + mark CDN down
 * - entry module: single-flight loader with CDN → origin fallback (no double React)
 */
import fs from 'node:fs'
import path from 'node:path'

const distDir = path.resolve(process.argv[2] || 'dist')
const cdn = String(process.env.VITE_MINIAPP_ASSET_CDN || '')
  .trim()
  .replace(/\/$/, '')

if (!cdn) {
  console.error('[patch-miniapp-cdn-html] VITE_MINIAPP_ASSET_CDN is empty')
  process.exit(1)
}

const htmlPath = path.join(distDir, 'index.html')
let html = fs.readFileSync(htmlPath, 'utf8')

if (!html.includes('__gnhAssetUrl')) {
  console.error('[patch-miniapp-cdn-html] index.html missing __gnhAssetUrl helper')
  process.exit(1)
}

html = html.replace(
  /window\.__GNH_ASSET_CDN\s*=\s*window\.__GNH_ASSET_CDN\s*\|\|\s*['"][^'"]*['"]\s*;?/,
  `window.__GNH_ASSET_CDN = ${JSON.stringify(cdn)};`,
)

function toLocalAssetsPath(urlOrPath) {
  const raw = String(urlOrPath)
  const idx = raw.indexOf('/assets/')
  if (idx === -1) return null
  return raw.slice(idx)
}

// Stylesheets pointing at CDN (or absolute CDN base).
html = html.replace(
  /<link([^>]*\brel=["']stylesheet["'][^>]*)href=["']([^"']+)["']([^>]*)>/gi,
  (m, pre, href, post) => {
    if (!href.includes('/assets/') || !href.includes('.css')) return m
    const local = toLocalAssetsPath(href)
    if (!local) return m
    const cdnHref = href.startsWith('http') ? href : `${cdn}${local}`
    if (/\bonerror=/.test(pre + post)) {
      return `<link${pre}href="${cdnHref}"${post}>`
    }
    return `<link${pre}href="${cdnHref}"${post} onerror="this.onerror=null;try{(window.__gnhMarkCdnDown||function(){sessionStorage.setItem('gnh_cdn_down','1');sessionStorage.setItem('gnh_cdn_down_at',String(Date.now()))})()}catch(e){}this.href='${local}'">`
  },
)

// Modern entry: either absolute CDN src or /assets/index-*.js under CDN base build.
const moduleRe =
  /<script\s+type=["']module["']([^>]*)\ssrc=["']([^"']*\/assets\/index-[^"']+\.js)["']([^>]*)><\/script>/i
const moduleMatch = html.match(moduleRe)
if (!moduleMatch) {
  console.error('[patch-miniapp-cdn-html] modern entry module script not found')
  process.exit(1)
}

const entryHref = moduleMatch[2]
const entryLocal = toLocalAssetsPath(entryHref)
if (!entryLocal) {
  console.error('[patch-miniapp-cdn-html] cannot map entry to /assets/...')
  process.exit(1)
}
const entryCdn = entryHref.startsWith('http') ? entryHref : `${cdn}${entryLocal}`

const loader = `<script type="module">
(function(){
  if (window.__GNH_ENTRY_LOADER__) return;
  window.__GNH_ENTRY_LOADER__ = 1;
  var cdn = ${JSON.stringify(cdn)};
  var local = ${JSON.stringify(entryLocal)};
  var cdnSrc = ${JSON.stringify(entryCdn)};
  function preferCdn(){
    try {
      if (typeof window.__gnhCdnDownActive === 'function') return !window.__gnhCdnDownActive();
      return sessionStorage.getItem('gnh_cdn_down') !== '1';
    } catch (e) { return true; }
  }
  function markDown(){
    try {
      if (typeof window.__gnhMarkCdnDown === 'function') window.__gnhMarkCdnDown();
      else {
        sessionStorage.setItem('gnh_cdn_down', '1');
        sessionStorage.setItem('gnh_cdn_down_at', String(Date.now()));
      }
    } catch (e) {}
  }
  function inject(src){
    var s = document.createElement('script');
    s.type = 'module';
    s.crossOrigin = '';
    s.src = src;
    document.head.appendChild(s);
  }
  function loadLocal(){
    markDown();
    inject(local);
  }
  function looksLikeJs(ctype, buf){
    var c = String(ctype || '').toLowerCase();
    if (c.indexOf('javascript') !== -1 || c.indexOf('ecmascript') !== -1) return true;
    if (c.indexOf('html') !== -1) return false;
    try {
      var head = new TextDecoder().decode(buf.slice(0, 64)).replace(/^\\uFEFF/, '').trim();
      if (!head) return false;
      if (head.charAt(0) === '<' || /^<!doctype/i.test(head) || /^<html/i.test(head)) return false;
      return /^(import |export |const |let |var |function |class |\\(|!)/.test(head);
    } catch (e) { return false; }
  }
  // Mobile WKWebView rejects module scripts when CDN/origin SPA returns HTML 200.
  // Prefetch+MIME check before inject; single-flight entry only.
  function boot(){
    if (!preferCdn()) { inject(local); return; }
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var to = setTimeout(function(){ try { ctrl && ctrl.abort(); } catch (e) {} }, 3500);
    fetch(cdnSrc, { mode: 'cors', credentials: 'omit', signal: ctrl ? ctrl.signal : undefined })
      .then(function(res){
        if (!res.ok) throw new Error('cdn_http');
        return res.arrayBuffer().then(function(buf){
          if (!looksLikeJs(res.headers.get('content-type'), buf)) throw new Error('cdn_mime');
          inject(cdnSrc);
        });
      })
      .catch(function(){ loadLocal(); })
      .finally(function(){ clearTimeout(to); });
  }
  boot();
})();
</script>`

html = html.replace(moduleRe, loader)

// Legacy polyfill / entry data-src: keep CDN but also provide local data-fallback.
html = html.replace(
  /(data-src=["'])([^"']*\/assets\/[^"']+\.js)(["'])/gi,
  (_m, a, href, b) => {
    const local = toLocalAssetsPath(href)
    const cdnHref = href.startsWith('http') ? href : `${cdn}${local}`
    return `${a}${cdnHref}${b}`
  },
)

fs.writeFileSync(htmlPath, html)

// CSS loaded from CDN or origin fallback must use relative font/asset urls
// (document-root /assets/... would always hit Timeweb even when CSS is on CDN).
let cssRewritten = 0
for (const name of fs.readdirSync(path.join(distDir, 'assets'))) {
  if (!name.endsWith('.css')) continue
  const fp = path.join(distDir, 'assets', name)
  const before = fs.readFileSync(fp, 'utf8')
  const after = before.split(`${cdn}/assets/`).join('./')
  if (after !== before) {
    fs.writeFileSync(fp, after)
    cssRewritten += 1
  }
}

console.log('[patch-miniapp-cdn-html] OK', { cdn, entryLocal, cssRewritten, html: htmlPath })
