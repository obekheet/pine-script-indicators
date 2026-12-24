// TradingView Access API bridge for Gumroad pings (Cloudflare Worker, no dependencies).
// Grants access to your public invite-only scripts when a Gumroad sale arrives and removes it
// on refund, dispute, revoked access or a subscription that has ended.
//
// Open source, MIT. Not run against a live TradingView key by its authors yet: test with your own
// username first (see README). Never put your API key in this file; set it as a Worker secret.
//
// Settings (Worker variables; the first two as secrets):
//   TV_API_KEY        your TradingView Access API key (tvk_...)            required, secret
//   PING_TOKEN        a long random string; Gumroad's ping URL ends ?t=<it>  required, secret
//   GUMROAD_SIGNING_SECRET  if your Gumroad account signs pings, its secret  optional, secret
//   TV_SCRIPT_IDS     comma-separated script ids from the script URLs        required
//   USERNAME_FIELD    the checkout field buyers type their username in       default "TradingView username"
//   ACCESS_DAYS       days of access per sale or renewal; empty = no expiry  default "35"
//   PRODUCT_IDS       comma-separated Gumroad product ids to act on; empty = all

const API = "https://www.tradingview.com/api/public/v1/pine/scripts/";
const REMOVE_EVENTS = new Set(["refund", "dispute", "access_revoked", "subscription_ended"]);
const GRANT_EVENTS = new Set(["sale", "access_restored", "subscription_restarted", "dispute_won"]);

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return text(405, "POST only");
    const raw = await request.text();
    if (!(await authorised(request, raw, env))) return text(401, "bad token or signature");

    const p = parseBody(raw, request.headers.get("content-type") || "");
    const event = p.resource_name || "sale";
    const productIds = list(env.PRODUCT_IDS);
    if (productIds.length && p.product_id && !productIds.includes(p.product_id)) return text(200, "ignored: product");

    const username = findUsername(p, env.USERNAME_FIELD || "TradingView username");
    if (!username) return text(200, "ignored: no TradingView username in the ping");

    let action = null;
    if (REMOVE_EVENTS.has(event)) action = "remove";
    else if (GRANT_EVENTS.has(event)) action = isTrue(p.refunded) || isTrue(p.disputed) ? "remove" : "grant";
    if (!action) return text(200, "ignored: event " + event); // e.g. "cancellation": access runs to the paid end

    const scripts = list(env.TV_SCRIPT_IDS);
    if (!scripts.length || !env.TV_API_KEY) return text(500, "TV_SCRIPT_IDS or TV_API_KEY not set");
    const expires = action === "grant" ? expiry(env.ACCESS_DAYS) : null;

    const results = [];
    for (const id of scripts) {
      const url = API + encodeURIComponent(id) + "/access/" + encodeURIComponent(username) + "/";
      const init = { method: action === "grant" ? "POST" : "DELETE", headers: { "X-Api-Key": env.TV_API_KEY } };
      if (action === "grant") {
        init.headers["Content-Type"] = "application/json";
        init.body = JSON.stringify({ expires_at: expires });
      }
      const r = await fetch(url, init);
      let code = "";
      if (!r.ok) { try { code = (await r.json()).code || ""; } catch (_) {} }
      results.push({ id, status: r.status, code });
      // 429 and 5xx: answer 503 so Gumroad retries the ping later. Grants and removals are idempotent.
      if (r.status === 429 || r.status >= 500) return text(503, JSON.stringify(results));
    }
    console.log(JSON.stringify({ event, action, username, expires, results }));
    return text(200, JSON.stringify(results)); // 4xx like user_not_found are logged, not retried
  },
};

async function authorised(request, raw, env) {
  const t = new URL(request.url).searchParams.get("t") || "";
  if (!env.PING_TOKEN || !safeEqual(t, env.PING_TOKEN)) return false;
  if (!env.GUMROAD_SIGNING_SECRET) return true;
  // Header "X-Gumroad-Signature: t=<unix>,v1=<hex HMAC-SHA256 of '<unix>.<raw body>'>"
  const h = request.headers.get("x-gumroad-signature") || "";
  const ts = (h.match(/t=(\d+)/) || [])[1];
  const sig = (h.match(/v1=([0-9a-f]+)/) || [])[1];
  if (!ts || !sig || Math.abs(Date.now() / 1000 - Number(ts)) > 600) return false;
  return safeEqual(await hmacHex(env.GUMROAD_SIGNING_SECRET, ts + "." + raw), sig);
}

async function hmacHex(secret, msg) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const buf = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function parseBody(raw, type) {
  if (type.includes("json")) { try { return JSON.parse(raw); } catch (_) { return {}; } }
  const out = {};
  for (const [k, v] of new URLSearchParams(raw)) out[k] = v;
  return out;
}

// Gumroad sends a checkout field both as a top-level key and inside custom_fields
// (custom_fields[Name] in form pings, an object in JSON pings; subscription events carry only the latter).
function findUsername(p, field) {
  const want = field.toLowerCase();
  const cf = p.custom_fields && typeof p.custom_fields === "object" ? p.custom_fields : {};
  let v = null;
  for (const [k, val] of Object.entries(p)) {
    const key = k.toLowerCase();
    if (key === want || key === "custom_fields[" + want + "]") v = val;
  }
  for (const [k, val] of Object.entries(cf)) if (k.toLowerCase() === want) v = val;
  if (typeof v !== "string") return null;
  v = v.trim().replace(/^@/, "").replace(/^https?:\/\/[^/]*tradingview\.com\/u\//i, "").replace(/\/.*$/, "");
  return /^[A-Za-z0-9_.-]{1,64}$/.test(v) ? v : null;
}

function expiry(days) {
  const d = days === undefined ? "35" : String(days).trim();
  if (d === "") return null;
  return new Date(Date.now() + Number(d) * 86400000).toISOString().replace(/\.\d{3}Z$/, "Z");
}

const list = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean);
const isTrue = (v) => v === true || v === "true";
const text = (status, body) => new Response(body, { status, headers: { "content-type": "text/plain" } });
