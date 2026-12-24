// Offline tests: node test.mjs (mocks TradingView, sends Gumroad-shaped pings). No network.
import worker from "./worker.js";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

const calls = [];
let reply = () => new Response(null, { status: 201 });
globalThis.fetch = async (url, init) => { calls.push({ url, ...init }); return reply(url, init); };
const env = { TV_API_KEY: "tvk_test", PING_TOKEN: "tok123", TV_SCRIPT_IDS: "AbCdEfGh,XyZ12345" };
const form = (o) => new URLSearchParams(o).toString();
const send = (body, { t = "tok123", type = "application/x-www-form-urlencoded", headers = {}, e = env } = {}) =>
  worker.fetch(new Request("https://bridge.example/?t=" + t, { method: "POST", body, headers: { "content-type": type, ...headers } }), e);

// 1 sale, form ping, username as top-level and bracketed custom field -> grant on both scripts, 35-day expiry
calls.length = 0;
let r = await send(form({ resource_name: "sale", product_id: "p1", "TradingView username": "@Trader_1", "custom_fields[TradingView username]": "@Trader_1", refunded: "false" }));
assert.equal(r.status, 200); assert.equal(calls.length, 2);
assert.equal(calls[0].method, "POST"); assert.match(calls[0].url, /scripts\/AbCdEfGh\/access\/Trader_1\/$/);
const exp = JSON.parse(calls[0].body).expires_at; const days = (Date.parse(exp) - Date.now()) / 86400000;
assert.ok(days > 34.9 && days < 35.1, "35 days"); assert.equal(calls[0].headers["X-Api-Key"], "tvk_test");

// 2 wrong token -> 401, no calls
calls.length = 0; r = await send(form({ resource_name: "sale", "TradingView username": "a" }), { t: "nope" });
assert.equal(r.status, 401); assert.equal(calls.length, 0);

// 3 refund event, JSON ping with custom_fields object -> DELETE
calls.length = 0; r = await send(JSON.stringify({ resource_name: "refund", custom_fields: { "TradingView username": "trader1" } }), { type: "application/json" });
assert.equal(r.status, 200); assert.equal(calls[0].method, "DELETE"); assert.equal(calls.length, 2);

// 4 cancellation -> ignored (access runs to the end of the paid period)
calls.length = 0; r = await send(form({ resource_name: "cancellation", "custom_fields[TradingView username]": "trader1" }));
assert.equal(calls.length, 0); assert.match(await r.text(), /ignored: event cancellation/);

// 5 subscription_ended -> DELETE
calls.length = 0; r = await send(form({ resource_name: "subscription_ended", "custom_fields[TradingView username]": "trader1" }));
assert.equal(calls[0].method, "DELETE");

// 6 sale already refunded -> DELETE; ACCESS_DAYS "" -> null expiry on a normal sale
calls.length = 0; await send(form({ resource_name: "sale", "TradingView username": "x1", refunded: "true" }));
assert.equal(calls[0].method, "DELETE");
calls.length = 0; await send(form({ "TradingView username": "x1" }), { e: { ...env, ACCESS_DAYS: "" } });
assert.equal(JSON.parse(calls[0].body).expires_at, null);

// 7 bad username and missing field -> ignored
calls.length = 0; r = await send(form({ "TradingView username": "bad name; drop" }));
assert.equal(calls.length, 0); assert.match(await r.text(), /no TradingView username/);

// 8 product filter
calls.length = 0; r = await send(form({ product_id: "other", "TradingView username": "x1" }), { e: { ...env, PRODUCT_IDS: "p1" } });
assert.equal(calls.length, 0);

// 9 rate limit -> 503 so Gumroad retries
calls.length = 0; reply = () => new Response(JSON.stringify({ code: "rate_limit" }), { status: 429 });
r = await send(form({ "TradingView username": "x1" })); assert.equal(r.status, 503);
// 10 user_not_found -> 200 (logged, not retried)
reply = () => new Response(JSON.stringify({ code: "user_not_found" }), { status: 404 });
r = await send(form({ "TradingView username": "x1" })); assert.equal(r.status, 200); assert.match(await r.text(), /user_not_found/);
reply = () => new Response(null, { status: 201 });

// 11 signed pings: good signature passes, stale or wrong fails
const secret = "s3cret"; const body = form({ "TradingView username": "x1" }); const ts = Math.floor(Date.now() / 1000);
const sig = (t, b) => "t=" + t + ",v1=" + createHmac("sha256", secret).update(t + "." + b).digest("hex");
const se = { ...env, GUMROAD_SIGNING_SECRET: secret };
r = await send(body, { e: se, headers: { "x-gumroad-signature": sig(ts, body) } }); assert.equal(r.status, 200);
r = await send(body, { e: se, headers: { "x-gumroad-signature": sig(ts - 3600, body) } }); assert.equal(r.status, 401);
r = await send(body, { e: se, headers: { "x-gumroad-signature": sig(ts, body + "x") } }); assert.equal(r.status, 401);

// 12 profile URL pasted as username
calls.length = 0; await send(form({ "TradingView username": "https://www.tradingview.com/u/SomeOne/" }));
assert.match(calls[0].url, /access\/SomeOne\/$/);

console.log("all 12 tests passed");
