// Link preview: GET /.netlify/functions/preview?url=https://...
// Returns {ok,title,image,video,desc}. Runs on the server because browsers cannot read other sites (CORS).
const BAD = /^(localhost|.*\.local|.*\.internal|metadata\..*)$/i;
function abs(u, b) { try { return new URL(u, b).href; } catch (e) { return ""; } }
function meta(html, names) {
  for (const n of names) {
    const re1 = new RegExp('<meta[^>]+(?:property|name)=["\']' + n + '["\'][^>]*content=["\']([^"\']+)["\']', "i");
    const re2 = new RegExp('<meta[^>]+content=["\']([^"\']+)["\'][^>]*(?:property|name)=["\']' + n + '["\']', "i");
    const m = html.match(re1) || html.match(re2);
    if (m) return m[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  }
  return "";
}
exports.handler = async (event) => {
  const H = { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "public, max-age=3600" };
  const out = (o, c) => ({ statusCode: c || 200, headers: H, body: JSON.stringify(o) });
  let u;
  try { u = new URL((event.queryStringParameters || {}).url || ""); } catch (e) { return out({ ok: false, error: "bad url" }, 400); }
  if (u.protocol !== "https:" || BAD.test(u.hostname) || /^[\d.]+$/.test(u.hostname) || u.hostname.includes(":") || !u.hostname.includes(".")) return out({ ok: false, error: "not allowed" }, 400);
  const ytm = u.href.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/);
  if (ytm) return out({ ok: true, title: "", image: "https://img.youtube.com/vi/" + ytm[1] + "/hqdefault.jpg", video: "", yt: ytm[1] });
  if (/\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(u.pathname)) return out({ ok: true, image: u.href });
  if (/\.(mp4|webm|mov)(\?|$)/i.test(u.pathname)) return out({ ok: true, video: u.href });
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 8000);
  try {
    const r = await fetch(u.href, { signal: ac.signal, redirect: "follow", headers: { "user-agent": "Mozilla/5.0 (compatible; CMHubPreview/1.0; +link-preview)", accept: "text/html,*/*" } });
    const ct = r.headers.get("content-type") || "";
    if (/^image\//.test(ct)) return out({ ok: true, image: u.href });
    if (/^video\//.test(ct)) return out({ ok: true, video: u.href });
    const html = (await r.text()).slice(0, 600000);
    const base = r.url || u.href;
    let video = meta(html, ["og:video:secure_url", "og:video:url", "og:video", "twitter:player:stream"]);
    if (!video) { const m = html.match(/<video[^>]+src=["']([^"']+)["']/i) || html.match(/<source[^>]+src=["']([^"']+\.(?:mp4|webm|mov)[^"']*)["']/i); if (m) video = m[1]; }
    let image = meta(html, ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]);
    const title = meta(html, ["og:title", "twitter:title"]) || ((html.match(/<title[^>]*>([^<]+)/i) || [])[1] || "").trim();
    const desc = meta(html, ["og:description", "twitter:description", "description"]);
    video = video ? abs(video, base) : ""; image = image ? abs(image, base) : "";
    if (video && !/\.(mp4|webm|mov)(\?|$)/i.test(video) && !/video/i.test(meta(html, ["og:video:type"]))) video = "";
    return out({ ok: !!(image || video || title), title: title.slice(0, 160), desc: desc.slice(0, 220), image, video });
  } catch (e) { return out({ ok: false, error: String(e.name || e) }); } finally { clearTimeout(t); }
};
