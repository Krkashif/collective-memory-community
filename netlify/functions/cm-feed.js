// Fetches the newest posts from collectivememory.ai on the server (the browser cannot, CORS).
// kind=daily   -> newest 2 posts of the daily-challenge account (today + previous)
// kind=winners -> newest 3 memories on the Collective Memory home page
// Add &debug=1 to see what was found. Only the two fixed URLs below are ever fetched.
const URLS = {
  daily: "https://www.collectivememory.ai/user/p3YYfclHDrYMVVHZsPF3HJpI6642",
  winners: "https://www.collectivememory.ai/"
};
const LIMIT = { daily: 2, winners: 3 };
const IMG_KEY = /(image|img|thumb|cover|photo|poster|preview|media)/i;
const BAD_IMG = /(logo|favicon|icon|avatar|sprite|\.svg|\.ico)/i;

function abs(u, base) { try { return new URL(u, base).href; } catch (e) { return ""; } }
function walk(o, base, out, depth) {
  if (!o || depth > 9 || out.length > 60) return;
  if (Array.isArray(o)) { o.forEach((x) => walk(x, base, out, depth + 1)); return; }
  if (typeof o !== "object") return;
  let img = "";
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (typeof v === "string" && IMG_KEY.test(k) && /^(https?:)?\/\//.test(v) && !BAD_IMG.test(v)) { img = v; break; }
    if (Array.isArray(v) && IMG_KEY.test(k) && typeof v[0] === "string" && /^https?:/.test(v[0]) && !BAD_IMG.test(v[0])) { img = v[0]; break; }
  }
  if (img) {
    const title = o.title || o.caption || o.name || o.description || o.text || "";
    let url = o.url || o.link || o.shareUrl || o.permalink || "";
    if (!url && (o.id || o.uuid || o.slug)) url = "";
    out.push({ title: String(title).slice(0, 140), image: abs(img, base), url: url ? abs(url, base) : base });
  }
  for (const k of Object.keys(o)) walk(o[k], base, out, depth + 1);
}
function extract(html, base) {
  const out = [];
  const nx = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (nx) { try { walk(JSON.parse(nx[1]), base, out, 0); } catch (e) {} }
  const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  ld.forEach((m) => { try { walk(JSON.parse(m[1]), base, out, 0); } catch (e) {} });
  if (!out.length) {
    const og = (p) => { const m = html.match(new RegExp('<meta[^>]+property=["\']' + p + '["\'][^>]+content=["\']([^"\']+)', "i")) || html.match(new RegExp('<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']' + p + '["\']', "i")); return m ? m[1] : ""; };
    const i = og("og:image");
    if (i && !BAD_IMG.test(i)) out.push({ title: og("og:title"), image: abs(i, base), url: og("og:url") || base });
  }
  if (out.length < 2) {
    [...html.matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi)].forEach((m) => {
      const u = abs(m[1], base);
      if (u && !BAD_IMG.test(u) && /^https:/.test(u)) { const a = m[0].match(/alt=["']([^"']*)/i); out.push({ title: a ? a[1] : "", image: u, url: base }); }
    });
  }
  const seen = new Set();
  return out.filter((x) => x.image && !seen.has(x.image) && seen.add(x.image));
}
const resp = (code, body) => ({ statusCode: code, headers: { "content-type": "application/json", "cache-control": "public, max-age=300, s-maxage=600", "access-control-allow-origin": "*" }, body: JSON.stringify(body) });

exports.handler = async (ev) => {
  const q = ev.queryStringParameters || {};
  const kind = q.kind;
  if (!URLS[kind]) return resp(400, { ok: false, error: "kind must be daily or winners" });
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(URLS[kind], { headers: { "user-agent": "Mozilla/5.0 (compatible; CMHubBot/1.0)", accept: "text/html,application/json" }, signal: ctrl.signal, redirect: "follow" });
    const html = await r.text();
    const items = extract(html, URLS[kind]).slice(0, LIMIT[kind]);
    const body = { ok: items.length > 0, kind, source: URLS[kind], items };
    if (q.debug) body.debug = { status: r.status, length: html.length, hasNextData: /__NEXT_DATA__/.test(html), head: html.slice(0, 400) };
    return resp(200, body);
  } catch (e) {
    return resp(200, { ok: false, kind, source: URLS[kind], items: [], error: String(e.message || e) });
  } finally { clearTimeout(t); }
};
