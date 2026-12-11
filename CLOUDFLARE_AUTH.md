# Cloudflare authentication setup

## Gear Shop checkout

The Gear Shop is served at `/shop` with product photos bundled in the Worker’s static assets. Apply D1 migration `0024_shop_orders.sql` before enabling checkout. The protected admin page lists purchases and delivery details under **Shop orders**.

Set the Worker secrets `SHOP_RAZORPAY_KEY_ID`, `SHOP_RAZORPAY_KEY_SECRET`, and `SHOP_RAZORPAY_WEBHOOK_SECRET` from the Razorpay account for the shop. Configure a `payment.captured` webhook at `https://trekking.trekking-india.workers.dev/api/shop/webhook` using the same webhook secret and enable automatic capture. Test keys enable test checkout. Before switching to live keys and setting `SHOP_LIVE_CHECKOUT=true`, confirm the catalog, current prices, inventory, India delivery and shipping charges, return terms, and how paid orders will be fulfilled. Checkout stays unavailable without payment configuration.

Use `npm run deploy:cloudflare` from an authenticated Wrangler session to deploy the Worker and the storefront assets.

Accounts and sessions are stored in D1 by the Cloudflare Worker. Apply database schema changes with `npm run migrate:d1:seed` (this applies pending D1 migrations) and deploy with `npm run build` followed by `npx wrangler deploy`.

Booking, trip-planner, and contact submissions are stored in the D1 `inquiries` table and shown in the admin page. Admin access is restricted to the verified Google account `sayanmandal72011902@gmail.com`.

Apply migration `0019_admin_accounts.sql` before deploying the Accounts page. The page counts unexpired sessions, even when a member has closed their browser. Blocking an account ends its sessions and prevents sign-in until the block expires or an administrator unblocks it. Removing an account deletes its profile, sessions, and gallery data. Submitted forms are kept separately.

## Private support chat

Apply D1 migration `0020_support_chat.sql` before deploying live chat. Members can open `/support-chat` from Contact or their account. The verified administrator replies from **Admin → Live chat**. Chat uses the existing `SUBMISSION_HUB` Durable Object binding for updates. One attachment of up to 10 MB can be sent per message. Supported photos and videos preview in chat, and other file types are available as downloads. Removing a member account also deletes its chat history and attachments.

## Member travel photo gallery

Signed-in users can submit JPG, PNG, or WebP photos up to 5 MB by choosing a file or dragging it onto the upload area. Image bytes are stored in 900 KB D1 chunks because D1 limits each BLOB or row to 2 MB. Photos are kept private until the verified administrator approves them; approved images are available only to signed-in users. Uploaders can delete their own photos, and the server checks photo ownership for every deletion. Admin photo submissions use the existing live admin update channel. Apply migration `0012_community_travel_photo_chunks.sql` after migration `0011_community_travel_photos.sql` before enabling uploads.

Apply the added D1 table migration and deploy the Worker and site assets:

```powershell
npm run migrate:d1:seed
npm run build
npx wrangler deploy --config wrangler.toml
```

## reCAPTCHA checkbox

reCAPTCHA is disabled by default. To enable it, set `RECAPTCHA=true` in `features.env`, confirm the `RECAPTCHA_API_KEY` secret is configured, then rebuild and deploy.

The public forms use the Google Cloud reCAPTCHA checkbox integration. The site loads `enterprise.js`; the Worker creates an assessment for each token. Add every production hostname used by the site to the key's allowed domains (for example `trekking.trekking-india.workers.dev`). In Google Cloud project `trekking-fc5d3`, enable the reCAPTCHA Enterprise API and create an API key restricted to that API. Add that API key to the `trekking` Worker as secret `RECAPTCHA_API_KEY` (do not use the legacy reCAPTCHA secret for this integration), then deploy:

```powershell
npx wrangler secret put RECAPTCHA_API_KEY --config wrangler.toml
npm run build
npx wrangler deploy --config wrangler.toml
```

When re-enabled, the checkbox will be required for account login, signup, password reset, trip planning, booking, contact, newsletter, and AI chat submissions. The Cloudflare Worker sends each single-use token to Google's CreateAssessment endpoint and accepts it only when Google reports it valid and its hostname matches the request hostname. Utility forms such as search and cookie preferences are not challenged.

## Google sign-in

Google verifies the user's identity and email. The Worker exchanges the authorization code with Google over HTTPS and validates the token's signature and claims before storing the account and session in D1. In Google Auth Platform, open **Clients** and select or create a **Web application** client. Add this exact authorized redirect URI. [Google OpenID Connect setup](https://developers.google.com/identity/openid-connect/openid-connect#setredirecturi)

`https://trekking.trekking-india.workers.dev/auth/google/callback`

Then add the client values as Worker secrets. Wrangler prompts for each value; do not commit secrets to the repository:

```powershell
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
```

## Apple sign-in

In Apple Developer, open **Certificates, Identifiers & Profiles**. Create a **Services ID** linked to your primary App ID with **Sign in with Apple** enabled. Register the domain `trekking.trekking-india.workers.dev` and this return URL on the Services ID. [Apple web setup](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web)

`https://trekking.trekking-india.workers.dev/auth/apple/callback`

Create a **Sign in with Apple** key associated with the same primary App ID and download the `.p8` file. Add these values to the `trekking` Worker's secrets. [Apple private key setup](https://developer.apple.com/help/account/capabilities/create-a-sign-in-with-apple-private-key/)

| Cloudflare secret | Apple Developer value |
| --- | --- |
| `APPLE_CLIENT_ID` | Services ID identifier |
| `APPLE_TEAM_ID` | Developer Team ID |
| `APPLE_KEY_ID` | Key ID of the Sign in with Apple key |
| `APPLE_PRIVATE_KEY` | Complete contents of the downloaded `.p8` file |

For Node hosting, set `APPLE_PRIVATE_KEY_PATH` to the private key file and `APPLE_REDIRECT_URI` to the HTTPS callback registered for that host. The account panel displays **Email verified** after verified Google or Apple sign-in. [Apple callback requirements](https://developer.apple.com/documentation/signinwithapplerestapi/request-an-authorization-to-the-sign-in-with-apple-server.)

## Password reset email

Resend sends password-reset email and acceptance/rejection messages for every submitted form. Configure `RESEND_API_KEY` and `EMAIL_FROM` as Worker secrets. Without these, bookirng and trip-planner users still receive the in-site notification while signed in, but email delivery is unavailable; contact form users require email delivery to receive the decision.

## Account email verification

New members can confirm their address with Google and then choose a username and password. The signup flow sends no email code. Existing unverified password accounts and **Your account → Change email** use emailed codes. Configure `RESEND_API_KEY` and `EMAIL_FROM` with a verified sender for these flows, and apply D1 migration `0016_email_verification.sql`. Codes expire after ten minutes. Members can request another after one minute.
 
## Existing Firebase accounts

The D1 auth tables start empty. Existing Firebase user rows and password hashes were not available to migrate from this workspace. Do not delete the Firebase project or its user data. Existing password accounts need a proper export/import path or a password reset; Google users can sign in and link to a D1 account when the verified email matches.
