# TradingView Access API bridge for Gumroad

A small Cloudflare Worker that grants a buyer access to your public invite-only TradingView scripts when Gumroad
reports a sale, and removes it on a refund, a dispute, revoked access or an ended subscription. It uses
TradingView's official Access API (API key in the `X-Api-Key` header), not browser cookies or a disabled 2FA.

Explained, with what it does not do: https://taughttotrade.com/tradingview-access-api

**Status:** 12 offline tests pass (`node test.mjs`, TradingView mocked). The authors have not yet run it against a
live TradingView key. Test it on your own second account before you connect real sales.

## What happens per Gumroad event

| Gumroad `resource_name` | Action |
|---|---|
| `sale` (also every subscription renewal) | grant, expiry now + `ACCESS_DAYS` (default 35) |
| `sale` with `refunded` or `disputed` true | remove |
| `refund`, `dispute`, `access_revoked`, `subscription_ended` | remove |
| `access_restored`, `subscription_restarted`, `dispute_won` | grant |
| `cancellation` | nothing: access runs out at its expiry or on `subscription_ended` |

Grants and removals are safe to repeat (TradingView treats them as idempotent). A TradingView 429 or 5xx makes the
Worker answer 503, so Gumroad retries the ping. A 4xx such as `user_not_found` is logged and not retried.

## Set up

1. On Gumroad, add a required checkout field named exactly `TradingView username` to the product.
2. On TradingView (public invite-only script needed), profile settings, API keys, create a key. Copy the script id
   from each script URL (`tradingview.com/script/AbCdEfGh-Name/` gives `AbCdEfGh`).
3. Create a Cloudflare Worker from `worker.js`. Add secrets `TV_API_KEY` and `PING_TOKEN` (a long random string),
   and variables `TV_SCRIPT_IDS` (comma-separated), optionally `ACCESS_DAYS`, `USERNAME_FIELD`, `PRODUCT_IDS`.
4. In Gumroad's Ping setting (Settings, Advanced) put `https://<your-worker>.workers.dev/?t=<PING_TOKEN>`. For
   refunds, cancellations and ended subscriptions, subscribe the same URL to those resources through Gumroad's
   resource subscriptions API. If your Gumroad account offers ping signing, set `GUMROAD_SIGNING_SECRET` too.
5. Buy your own product with a full-discount code (a seller's own purchase is marked `test`) and check the
   script's Manage access list.

## Where it fails

- A buyer who types the wrong username gets nothing; the Worker logs `user_not_found`. You still grant by hand.
- A buyer who changes the field later is not followed; only the username in the ping counts.
- `ACCESS_DAYS` empty means no expiry. From 1 February 2027 every active access takes one of your seats (100 with
  Premium), so access with no expiry keeps a seat forever. Expiry plus renewals frees seats when people leave.
- TradingView limits: 60 requests a minute across all keys, 1,000 new users a day per script. Keys expire (30 days to
  1 year); when the key expires every grant fails until you replace it.
- Gumroad pings are not signed on every account. Without a signature, the token in the URL is the only lock; keep
  the URL private and rotate the token if it leaks.
- Only Gumroad payloads are parsed. Whop, Stripe and others need their own small parser.

Education only. Not affiliated with TradingView or Gumroad. MIT licence (see the repository's LICENSE).
