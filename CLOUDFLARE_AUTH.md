# Cloudflare authentication setup

Email/password accounts and sessions are stored in D1 by the Cloudflare Worker. Apply database schema changes with `npm run migrate:d1:seed` (this applies pending D1 migrations) and deploy with `npm run build` followed by `npx wrangler deploy`.

Booking, trip-planner, and contact submissions are stored in the D1 `inquiries` table and shown in the admin page. Admin access is restricted to the verified Google account `sayanmandal72011902@gmail.com`.

## Member travel photo gallery

Signed-in users can submit JPG, PNG, or WebP photos up to 5 MB by choosing a file or dragging it onto the upload area. Image bytes are stored in 900 KB D1 chunks because D1 limits each BLOB or row to 2 MB. Photos are kept private until the verified administrator approves them; approved images are available only to signed-in users. Uploaders can delete their own photos, and the server checks photo ownership for every deletion. Admin photo submissions use the existing live admin update channel. Apply migration `0012_community_travel_photo_chunks.sql` after migration `0011_community_travel_photos.sql` before enabling uploads.

Apply the added D1 table migration and deploy the Worker and site assets:

```powershell
npm run migrate:d1:seed
npm run build
npx wrangler deploy --config wrangler.toml
```

## reCAPTCHA checkbox

reCAPTCHA is currently disabled in both the browser and Worker. Forms can be submitted without a CAPTCHA token. To re-enable the integration, set `RECAPTCHA_ENABLED` to `true` in `app.js` and `functions/recaptcha.mjs`, confirm the `RECAPTCHA_API_KEY` Worker secret is configured, then rebuild and deploy.

The public forms use the Google Cloud reCAPTCHA checkbox integration. The site loads `enterprise.js`; the Worker creates an assessment for each token. Add every production hostname used by the site to the key's allowed domains (for example `trekking.trekking-india.workers.dev`). In Google Cloud project `trekking-fc5d3`, enable the reCAPTCHA Enterprise API and create an API key restricted to that API. Add that API key to the `trekking` Worker as secret `RECAPTCHA_API_KEY` (do not use the legacy reCAPTCHA secret for this integration), then deploy:

```powershell
npx wrangler secret put RECAPTCHA_API_KEY --config wrangler.toml
npm run build
npx wrangler deploy --config wrangler.toml
```

When re-enabled, the checkbox will be required for account login, signup, password reset, trip planning, booking, contact, newsletter, and AI chat submissions. The Cloudflare Worker sends each single-use token to Google's CreateAssessment endpoint and accepts it only when Google reports it valid and its hostname matches the request hostname. Utility forms such as search and cookie preferences are not challenged.

## Google sign-in

Google verifies the user's identity and email. The Worker exchanges the authorization code directly with Google over HTTPS and validates the returned identity claims before storing the account and session in D1. In Google Auth Platform, open **Clients** and select or create a **Web application** client. Add this exact authorized redirect URI. [Google OpenID Connect setup](https://developers.google.com/identity/openid-connect/openid-connect#setredirecturi)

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

## Optional phone verification

Signed-in users can add or change their phone number under **Your account → Phone number**. Trekking saves the number after Twilio Verify approves the SMS code. The verified number then fills empty phone fields on contact and trip enquiry forms. Users can edit the number on an individual form.

1. On a Twilio trial, open **Identity → Verify → Overview → Try out Verify**, send a test SMS, and find the Service SID (`VA…`) in the **Request** URL after `/Services/`. Use the trial service to test with a verified recipient. After upgrading, you can create a **Trekking** service under **Identity → Verify → Services** and use its SID. [Twilio Verify trial](https://www.twilio.com/docs/usage/trials/try-out-verify)
2. From **API keys & auth tokens**, create a **Standard** key in the **United States (US1)** region and save its SID (`SK…`) and secret when Twilio displays them. [Create an API key](https://www.twilio.com/docs/iam/api-keys/keys-in-console)
3. For public SMS delivery, Twilio requires an upgraded account and an approved Primary Compliance Profile. [Verify quickstarts](https://www.twilio.com/docs/verify/quickstarts)

Add the three values as secrets on the `trekking` Worker under **Settings → Variables and Secrets** or use Wrangler. Each command prompts for the value. Use the same variable names in the local `.env` file when testing with `npm run dev`. [Cloudflare Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)

```powershell
npx wrangler secret put TWILIO_VERIFY_SERVICE_SID --config wrangler.toml
npx wrangler secret put TWILIO_API_KEY_SID --config wrangler.toml
npx wrangler secret put TWILIO_API_KEY_SECRET --config wrangler.toml
```

Apply migration `0014_auth_phone_profiles.sql` with `npm run migrate:d1:seed`, then deploy with `npm run deploy:cloudflare`. With the service connected, sign in to Trekking, choose **Add number**, enter the trial recipient with its country code, and verify the text code.

## Existing Firebase accounts

The D1 auth tables start empty. Existing Firebase user rows and password hashes were not available to migrate from this workspace. Do not delete the Firebase project or its user data. Existing password accounts need a proper export/import path or a password reset; Google users can sign in and link to a D1 account when the verified email matches.
